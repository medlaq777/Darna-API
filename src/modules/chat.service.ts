import { GraphQLError } from "graphql";
import prisma from "../database/prisma.ts";

export class ChatService {
  
  // Find or create a conversation
  async findOrCreateConversation(propertyId: string, customerId: string) {
    // 1. Check if customer is the seller
    const property = await prisma.property.findUnique({
      where: { id: propertyId },
    });
    if (!property) {
      throw new GraphQLError("Property not found.");
    }
    if (property.ownerId === customerId) {
      throw new GraphQLError("You cannot start a conversation with yourself.");
    }

    // 2. Find or create the conversation
    return prisma.conversation.upsert({
      where: {
        propertyId_customerId: { propertyId, customerId },
      },
      create: {
        propertyId: propertyId,
        customerId: customerId,
      },
      update: {}, // Do nothing if it exists
      include: {
        property: true,
        customer: true,
      },
    });
  }

  // Create a new message
  async createMessage(
    conversationId: string,
    authorId: string,
    content: string
  ) {
    return prisma.message.create({
      data: {
        content: content,
        authorId: authorId,
        conversationId: conversationId,
      },
      include: {
        author: true, // Return author details
      },
    });
  }

  // Delete a specific message
  async deleteMessage(messageId: string, userId: string) {
    const message = await prisma.message.findUnique({
      where: { id: messageId },
    });

    // Authorization: Only the author can delete their message
    if (message?.authorId !== userId) {
      throw new GraphQLError("You are not authorized to delete this message.");
    }

    await prisma.message.delete({ where: { id: messageId } });
    return true;
  }

  // Delete an entire conversation and all its messages
  async deleteConversation(conversationId: string, userId: string) {
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { property: true },
    });

    // Authorization: Only the customer or seller can delete
    if (
      conversation?.customerId !== userId &&
      conversation?.property.ownerId !== userId
    ) {
      throw new GraphQLError(
        "You are not authorized to delete this conversation."
      );
    }

    // Use a transaction to delete all messages AND the conversation
    await prisma.$transaction([
      prisma.message.deleteMany({
        where: { conversationId: conversationId },
      }),
      prisma.conversation.delete({
        where: { id: conversationId },
      }),
    ]);

    return true;
  }
}
