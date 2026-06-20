import { Router, type IRouter } from "express";
import healthRouter from "./health";
import roomsRouter from "./rooms";
import entriesRouter from "./entries";
import galleryRouter from "./gallery";
import storageRouter from "./storage";

const router: IRouter = Router();

router.use(healthRouter);
router.use(roomsRouter);
router.use(entriesRouter);
router.use(galleryRouter);
router.use(storageRouter);

export default router;
