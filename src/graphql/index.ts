import { makeExecutableSchema } from "@graphql-tools/schema";
import { mergeTypeDefs } from "@graphql-tools/merge";
import { authTypeDefs } from "./schemas/authSchema.ts";
import { resolvers as authResolvers } from "./resolvers/auth.resolver.ts";
import { propertyTypeDefs } from "./schemas/property.schema.ts";
import { propertyResolvers } from "./resolvers/property.resolver.ts";

export const graphqlSchema = makeExecutableSchema({
  typeDefs: mergeTypeDefs([propertyTypeDefs, authTypeDefs]),
  resolvers: [propertyResolvers, authResolvers],
});
