export const authTypeDefs = `
  type Subscription {
    id: ID!
    status: String!
    endDate: String!
    plan: Plan!
  }

  type Mutation {
    subscripeToPlan(planId: String!): User!
  }

  type Notification {
    message: String!
    subscription: Subscription!
  }

  type Subscription {
    planExpired: Notification!
  }
`;
