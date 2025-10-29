import prisma from "../../database/prisma.ts";
import { addDays } from "../../utils/date.ts"
import PlanService from "./plan.service.ts"

class SubsriptionService {
  private planService = PlanService;
  async subscriptionToPlan(userId: string, planId: string) {
    const plan = await this.planService.getPlanById(planId);
    if (!plan) throw new Error("plan not found");
    const endDate = addDays(new Date, plan.duration);
    await prisma.user.update({
      where: { id: userId },
      data: { planId }
    });
    const subscription = await prisma.subscription.create({
      data: { userId, planId, endDate },
    });
    return subscription;
  }

  async findExpireSubscriptions(today: Date) {
    return prisma.subscription.findMany({
      where: { endDate: { lt: today } },
      include: { user: true, plan: true },
    });
  }
}

export default new SubsriptionService();
