import planService from "../../modules/subscription/plan.service.ts";
import subscriptionService from "../../modules/subscription/subscription.service.ts";
import { PubSub } from "graphql-subscriptions";
import { pubsub } from "../../utils/pubSub.ts";

export const planResolver = {
  Query: {
    getPlans: () => planService.getAllPlans(),
  },
  Mutation: {
    subscripeToPlan: async (_: any, { planId }: any, { user }: any) => {
      const sub = await subscriptionService.subscriptionToPlan(user.id, planId);
      return `Subscribed to ${planId} until ${sub.endDate}`;
    }
  },
  Subscription: {
    planExpired: {
      subscribe: () => pubsub.asyncIterableIterator(["PLAN_EXPIRED"]),
    },
  }
}
