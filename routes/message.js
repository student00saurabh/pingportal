const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn, isOwner, validateMessage } = require("../middleware.js");
const messageController = require("../controllers/message.js");

router.route("/inbox").get(isLoggedIn, wrapAsync(messageController.inbox));
//   .post(isLoggedIn, validateMessage, wrapAsync(messageController.sendMessage));

router
  .route("/admin")
  .get(isLoggedIn, wrapAsync(messageController.admindashboard));

router
  .route("/admin/userMessages/:id")
  .get(isLoggedIn, wrapAsync(messageController.viewUserMessages));

const isAdmin = (req, res, next) => {
  if (req.isAuthenticated() && req.user.role === "Admin") return next();
  req.flash("error", "Access denied!");
  res.redirect("/login");
};

// DELETE USER
router.delete("/admin/deleteUser/:id", isAdmin, messageController.deleteUser);

// CLEAR CHAT
router.delete("/admin/clearChat/:id", isAdmin, messageController.clearChat);
// router
//   .route("/:id")
//   .delete(isLoggedIn, isOwner, wrapAsync(messageController.deleteMessage));

module.exports = router;
