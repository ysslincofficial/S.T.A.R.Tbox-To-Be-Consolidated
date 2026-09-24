import { Router, type IRouter } from "express";
import healthRouter from "./health";
import identityRouter from "./identity";
import culturalFrameworksRouter from "./cultural-frameworks";
import integrationsRouter from "./integrations";
import brainstormRouter from "./brainstorm";
import ecosystemRouter from "./ecosystem";
import recommendationsRouter from "./recommendations";
import designRouter from "./design";
import inventoryRouter from "./inventory";
import analyzeRouter from "./analyze";
import aiAnalyzeRouter from "./ai-analyze";
import searchRouter from "./search";
import filesRouter from "./files";

const router: IRouter = Router();

router.use(healthRouter);
router.use(identityRouter);
router.use(culturalFrameworksRouter);
router.use(integrationsRouter);
router.use(brainstormRouter);
router.use(ecosystemRouter);
router.use(recommendationsRouter);
router.use(designRouter);
router.use(inventoryRouter);
router.use(analyzeRouter);
router.use(aiAnalyzeRouter);
router.use(searchRouter);
router.use(filesRouter);

export default router;
