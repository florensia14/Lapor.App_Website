import express from "express";
import verifyToken from "../middleware/authMiddleware.js";
import { getComments, getAllComments, createComment, updateComment, deleteComment, toggleLike, getLikeStatus,} from "../controllers/komentarControllers.js";

const komentarRouter = express.Router();
// GET ALL COMMENTS (admin - ManajemenLaporan)
komentarRouter.get("/semua", verifyToken, getAllComments);
// GET COMMENTS BY LAPORAN ID (?laporan_id=xxx)
komentarRouter.get("/", getComments);
// GET LIKE STATUS USER (?laporan_id=xxx)
komentarRouter.get("/likes", verifyToken, getLikeStatus);
// CREATE COMMENT
komentarRouter.post("/", verifyToken, createComment);
// UPDATE COMMENT
komentarRouter.put("/:id", verifyToken, updateComment);
// DELETE COMMENT
komentarRouter.delete("/:id", verifyToken, deleteComment);
// TOGGLE LIKE
komentarRouter.post("/:id/like", verifyToken, toggleLike);

export default komentarRouter;