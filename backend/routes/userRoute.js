import express from "express";
import upload from "../middleware/uploadMiddleware.js";
import verifyToken from "../middleware/authMiddleware.js";
import { getUsers, createUser, updateUser, deleteUser, getProfile, updateProfile, changePassword, getPendingUsers, approveUser,rejectUser,} from "../controllers/userController.js";

const router = express.Router();

// PROFILE — harus di atas /:id supaya tidak konflik

router.get("/profile",          verifyToken, getProfile);
router.put("/profile/password", verifyToken, changePassword);
router.put("/profile",          verifyToken, upload.single("fotoProfil"), updateProfile);


// PENDING — harus di atas /:id
router.get("/pending",       verifyToken, getPendingUsers);
router.put("/approve/:id",   verifyToken, approveUser);
router.put("/reject/:id",    verifyToken, rejectUser);


// KELOLA USER (SUPER ADMIN)
// upload.single di POST & PUT supaya foto bisa masuk
router.get(  "/",    verifyToken, getUsers);
router.post( "/",    verifyToken, upload.single("fotoProfil"), createUser);
router.put(  "/:id", verifyToken, upload.single("fotoProfil"), updateUser);
router.delete("/:id",verifyToken, deleteUser);

export default router;