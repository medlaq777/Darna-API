

export const chatTypeDefs = `
  # (Make sure your User and Property types are defined)
  type User {
    id: ID!
    name: String
  }
  
  type Property {
    id: ID!
    title: String
    # This computed field shows if the current user has a chat
    myConversationId: ID
  }
  
  type Message {
    id: ID!
    content: String!
    createdAt: String!
    author: User!
  }

  type Conversation {
    id: ID!
    createdAt: String!
    property: Property! # The subject
    customer: User!     # The initiator
    seller: User!       # The property owner
    messages: [Message!]!
  }

  type Query {
    # Get all my chats (both as customer and seller)
    myConversations: [Conversation!]!
    
    # Get a specific conversation and its messages
    getConversation(conversationId: ID!): Conversation!
  }

  # --- Mutations ---

  input CreateMessageInput {
    conversationId: ID!
    content: String!
  }

  type Mutation {
    # Customer clicks "Contact Seller"
    # This will find or create the chat room.
    startConversation(propertyId: ID!): Conversation!
    
    # Send a new message
    createMessage(data: CreateMessageInput!): Message!

    # Delete your own message
    deleteMessage(messageId: ID!): Boolean!

    # Delete an entire conversation
    deleteConversation(conversationId: ID!): Boolean!
  }
`;
