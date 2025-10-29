import prisma from "../../database/prisma.ts";

class PlanService {
  async getAllPlans() {
    return prisma.plan.findMany();
  }
  async getPlanById(planId: string) {
    return prisma.plan.findUnique({ where: { id: planId } });
  }
  async defaultPlans() {
    const plans = [
      { name: "Free", price: 0, duration: 30 },
      { name: "Pro", price: 10, duration: 90 },
      { name: "Premium", price: 30, duration: 365 },
    ];
    for (const plan of plans) {
      const existing = await prisma.plan.findFirst({ where: { name: plan.name } });
      if (!existing) await prisma.plan.create({ data: plan });
    }
  }
}

export default new PlanService();
