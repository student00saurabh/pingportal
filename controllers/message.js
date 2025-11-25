const User = require("../models/user.js");
const Message = require("../models/message.js");

module.exports.inbox = async (req, res) => {
  try {
    if (!req.user) return res.redirect("/login");

    const user = req.user;
    const admin = await User.findOne({ role: "Admin" });

    // if no admin in DB, render gracefully with empty receiver
    const receiverUser = admin || null;

    // If admin exists, fetch only messages between user and admin.
    // Otherwise, fetch messages where this user is participant (fallback).
    let messages;
    if (admin) {
      messages = await Message.find({
        $or: [
          { sender: user._id, reciver: admin._id },
          { sender: admin._id, reciver: user._id },
        ],
      })
        .populate("sender")
        .populate("reciver")
        .sort({ createdAt: 1 });
    } else {
      // fallback: fetch messages involving user (no admin in DB)
      messages = await Message.find({
        $or: [{ sender: user._id }, { reciver: user._id }],
      })
        .populate("sender")
        .populate("reciver")
        .sort({ createdAt: 1 });
    }

    const currUser = user;

    // pass string IDs for safer equality checks in EJS
    res.render("./chatroom/index.ejs", {
      messages,
      receiverUser,
      currUser,
      currUserId: String(currUser._id),
      receiverUserId: receiverUser ? String(receiverUser._id) : null,
    });
  } catch (err) {
    console.log("Inbox fetch error:", err);
    res.redirect("/");
  }
};

module.exports.admindashboard = async (req, res) => {
  try {
    const users = await User.find({ role: "User" });
    res.render("chatroom/dashboard.ejs", { users });
  } catch (err) {
    console.log("Admin dashboard error:", err);
    res.redirect("/admin");
  }
};

module.exports.viewUserMessages = async (req, res) => {
  try {
    const receiverId = req.params.id;
    const currUser = req.user;
    if (!currUser) return res.redirect("/admin/login");

    // User with whom admin is chatting
    const receiverUser = await User.findById(receiverId);
    if (!receiverUser) {
      // handle missing user
      return res.redirect("/admin");
    }

    // Fetch only messages exchanged between admin (currUser) and receiverUser
    const messages = await Message.find({
      $or: [
        { sender: receiverId, reciver: currUser._id },
        { sender: currUser._id, reciver: receiverId },
      ],
    })
      .populate("sender")
      .populate("reciver")
      .sort({ createdAt: 1 });

    res.render("chatroom/viewmessage.ejs", {
      receiverUser,
      messages,
      currUser,
      currUserId: String(currUser._id),
      receiverUserId: String(receiverUser._id),
    });
  } catch (err) {
    console.log("Error fetching messages:", err);
    res.redirect("/admin");
  }
};

module.exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    // Delete user
    await User.findByIdAndDelete(id);

    // Delete all chats related to user
    await Message.deleteMany({
      $or: [{ senderId: id }, { receiverId: id }],
    });

    req.flash("success", "User deleted successfully!");
    res.redirect("/admin");
  } catch (err) {
    console.log(err);
    req.flash("error", "Something went wrong while deleting user.");
    res.redirect("/admin");
  }
};

// CLEAR CHAT HISTORY — only remove messages
module.exports.clearChat = async (req, res) => {
  try {
    const { id } = req.params;

    await Message.deleteMany({
      $or: [{ senderId: id }, { receiverId: id }],
    });

    req.flash("success", "Chat history cleared successfully!");
    res.redirect("/admin");
  } catch (err) {
    console.log(err);
    req.flash("error", "Something went wrong while clearing chat.");
    res.redirect("/admin");
  }
};
