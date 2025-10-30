import cron from "node-cron";
import subscriptionService from "../modules/subscription/subscription.service.ts";
import { PubSub } from "graphql-subscriptions";
import { pubsub } from "../utils/pubSub.ts";
cron.schedule("00***", async () => {
  const today = new Date();
  const expired = await subscriptionService.findExpireSubscriptions(today);
  expired.forEach(sub => {
    pubsub.publish("PLAN_Expired", {
      planExpired: {
        message: `Your plan "${sub.plan.name}" has expired.`, subscription: sub,
      }
    });
  });
});
