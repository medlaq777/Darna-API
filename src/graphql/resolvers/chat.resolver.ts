import { GraphQLError } from "graphql";
import { z } from "zod";
import { ChatService } from "../../modules/chat.service.ts";
import prisma from "../../database/prisma.ts";

// (This is a placeholder for your auth logic)
// We get the user ID from the context (which is set up in server.ts)
const getUserIdFromContext = (context: any): string => {
  // In a real app, context.userId would be set by your auth middleware
  const userId = context.userId;
  if (!userId) {
    // For testing, you MUST replace this with a valid User ID
    return "clx_test_user_id_customer"; // <-- !! Replace this
    // throw new GraphQLError("Not authenticated");
  }
  return userId;
};

// --- Zod Validation Schemas ---
const CreateMessageSchema = z.object({
  conversationId: z.string().cuid("Invalid conversation ID"),
  content: z.string().min(1, "Message cannot be empty").max(1000),
});

// --- Initialize Service ---
const chatService = new ChatService();

export const chatResolvers = {
  Query: {
    // Get all my chats
    myConversations: async (_: any, __: any, context: any) => {
      const userId = getUserIdFromContext(context);
      // Using imported 'prisma'
      return prisma.conversation.findMany({
        where: {
          OR: [
            { customerId: userId }, // Chats I started
            { property: { ownerId: userId } }, // Chats I am the seller for
          ],
        },
        include: {
          property: true,
          customer: true,
          messages: {
            orderBy: { createdAt: "desc" },
            take: 1,
            include: { author: true },
          },
        },
      });
    },

    // Get all messages for one conversation
    getConversation: async (
      _: any,
      { conversationId }: { conversationId: string },
      context: any
    ) => {
      const userId = getUserIdFromContext(context);
      // Using imported 'prisma'
      const conversation = await prisma.conversation.findFirst({
        where: {
          id: conversationId,
          OR: [
            { customerId: userId },
            { property: { ownerId: userId } },
          ],
        },
        include: {
          property: true,
          customer: true,
          messages: {
            orderBy: { createdAt: "asc" },
            include: { author: true },
          },
        },
      });

      if (!conversation) {
        throw new GraphQLError(
          "Conversation not found or you are not a participant."
        );
      }
      return conversation;
    },
  },

  Mutation: {
    // Customer clicks "Contact Seller"
    startConversation: async (
      _: any,
      { propertyId }: { propertyId: string },
      context: any
    ) => {
      const customerId = getUserIdFromContext(context);
      // Logic (auth, find/create) is handled by the service
      // The service will also use the imported 'prisma'
      return chatService.findOrCreateConversation(propertyId, customerId);
    },

    // Send a new message
    createMessage: async (
      _: any,
      { data }: { data: z.infer<typeof CreateMessageSchema> },
      context: any
    ) => {
      const authorId = getUserIdFromContext(context);

      // 1. Validate Input
      const { conversationId, content } = CreateMessageSchema.parse(data);

      // 2. Authorize: Check if user is part of this chat
      // Using imported 'prisma'
      const conversation = await prisma.conversation.findFirst({
        where: {
          id: conversationId,
          OR: [
            { customerId: authorId },
            { property: { ownerId: authorId } },
          ],
        },
      });
      if (!conversation) {
        throw new GraphQLError("You are not a participant of this conversation.");
      }

      // 3. Call Service to create message
      const newMessage = await chatService.createMessage(
        conversationId,
        authorId,
        content
      );

      // 4. Broadcast with Socket.io
      // 'context.io' is ESSENTIAL and cannot be removed.
      context.io.to(conversationId).emit("newMessage", newMessage);

      return newMessage;
    },

    // Delete your own message
    deleteMessage: async (
      _: any,
      { messageId }: { messageId: string },
      context: any
    ) => {
      const userId = getUserIdFromContext(context);
      // Authorization is handled inside the service
      const success = await chatService.deleteMessage(messageId, userId);

      // Real-time update
      // Using imported 'prisma'
      const message = await prisma.message.findUnique({
        where: { id: messageId },
        select: { conversationId: true },
      });
      if (message) {
        // 'context.io' is ESSENTIAL
        context.io.to(message.conversationId).emit("messageDeleted", { messageId });
      }

      return success;
    },

    // Delete an entire conversation
    deleteConversation: async (
      _: any,
      { conversationId }: { conversationId: string },
      context: any
    ) => {
      const userId = getUserIdFromContext(context);
      // Authorization is handled inside the service
      const success = await chatService.deleteConversation(conversationId, userId);

      // Real-time update
      // 'context.io' is ESSENTIAL
      context.io.to(conversationId).emit("conversationDeleted", { conversationId });

      return success;
    },
  },

  // --- Computed Resolvers ---
  // (These resolvers "add" fields to your types)

  Conversation: {
    // Adds the "seller" field to the Conversation type
    seller: (parent: any, _: any, context: any) => {
      // The parent is the Conversation object.
      // Using imported 'prisma'
      return prisma.user.findFirst({
        where: { properties: { some: { id: parent.propertyId } } },
      });
    },
  },

  Property: {
    // Adds the "myConversationId" to the Property type
    myConversationId: async (parent: any, _: any, context: any) => {
      try {
        const customerId = getUserIdFromContext(context);
        // Using imported 'prisma'
        const conversation = await prisma.conversation.findUnique({
          where: {
            propertyId_customerId: {
              propertyId: parent.id,
              customerId: customerId,
            },
          },
          select: { id: true },
        });
        return conversation?.id || null;
      } catch (error) {
        return null; // User not logged in
      }
    },
  },
};

