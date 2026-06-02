import { Router, type IRouter } from "express";
import healthRouter from "./health";
import inventoryRouter from "./inventory";
import ordersRouter from "./orders";
import statsRouter from "./stats";
import businessRouter from "./business";
import bRouter from "./b";
import registerRouter from "./register";
import paystackRouter from "./paystack";
import eventsRouter from "./events";

const router: IRouter = Router();

router.use(healthRouter);
router.use(inventoryRouter);
router.use(ordersRouter);
router.use(statsRouter);
router.use(businessRouter);
router.use(bRouter);
router.use(registerRouter);
router.use(paystackRouter);
router.use(eventsRouter);

export default router;
