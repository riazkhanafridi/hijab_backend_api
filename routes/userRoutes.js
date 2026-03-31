import express from "express";
import { USER_ROLES } from "../config/constants.js";
import auth from "../middlewares/Auth.js";
import roleAuthorization from "../middlewares/roleAuthorization.js";

import { upload } from "../middlewares/upload.js";
import {
  getAllUsers,
  getUserStats,
  getUserById,
  toggleUserStatus,
  deleteUser,
  getMyProfile,
  updateMyProfile,
  changePassword,
  createUser,
  registerAdmin,
  login,
} from "../controllers/userController.js";

const router = express.Router();


// USER — Own Profile Routes

router
  .route("/self")
  .get(auth, getMyProfile)
  .patch(
    auth,
    upload.single("image"),
    updateMyProfile
  );

router
  .route("/change-password")
  .patch(auth, changePassword);


// ADMIN — User Management Routes

router
  .route("/stats")
  .get([auth, roleAuthorization([USER_ROLES.admin])], getUserStats);
router.route("/register").post(registerAdmin);
router
  .route("/")
  .get([auth, roleAuthorization([USER_ROLES.admin])], getAllUsers)
  .post(
    
     
      upload.single("avatar")
    ,
    createUser
  );
  router.route("/login").post(login);

router
  .route("/:userId")
  .get([auth, roleAuthorization([USER_ROLES.admin])], getUserById)
  .delete([auth, roleAuthorization([USER_ROLES.admin])], deleteUser);

router
  .route("/:userId/toggle-status")
  .patch([auth, roleAuthorization([USER_ROLES.admin])], toggleUserStatus);

export default router;