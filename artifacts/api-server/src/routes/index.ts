import { Router, type IRouter } from "express";
import healthRouter from "./health";
import roomsRouter from "./rooms";
import entriesRouter from "./entries";
import galleryRouter from "./gallery";
import storageRouter from "./storage";
import forumRouter from "./forum";
import devicesRouter from "./devices";
import adminRouter from "./admin";
import voiceCallRouter from "./voiceCall";
import feedbackRouter from "./feedback";

const router: IRouter = Router();

router.use(healthRouter);
router.use(roomsRouter);
router.use(entriesRouter);
router.use(galleryRouter);
router.use(storageRouter);
router.use(forumRouter);
router.use(devicesRouter);
router.use(adminRouter);
router.use(voiceCallRouter);
router.use(feedbackRouter);

export default router;
