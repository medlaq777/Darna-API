import prisma from "../../database/prisma.ts";
import { PropertyService } from "../../modules/property.service.ts";
import {
  CreatePropertyInputSchema,
  UpdatePropertyInputSchema,
  MediaInputSchema,
} from "../../utils/validation.ts";
import PropertyMiddleware from "../../middlewares/property.middleware.ts";
import JWT from "../../utils/jwt.ts";

interface AuthContext {
  token?: string;              
  user?: {                     
    id: string;
    Role: string;
  };
}

const propertyService = new PropertyService();

export const propertyResolvers = {
  Mutation: {
    createProperty: async (_: any, args: { data: any }, context: AuthContext) => {
      if (!context.token) throw new Error("Authentication required");

      // Décoder le token pour récupérer l’utilisateur
      const decoded = JWT.Get(context.token) as { id?: string; Role?: string } | null;
      if (!decoded || !decoded.id) throw new Error("Invalid token");
      context.user = { id: decoded.id, Role: decoded.Role || "user" };

      // Valider les données
      const validatedData = CreatePropertyInputSchema.parse(args.data);

      // Générer le slug
      const slug = validatedData.title.toLowerCase().replace(/\s+/g, "-");

      // Créer la propriété
      return await propertyService.createProperty({ ...validatedData, slug, ownerId: context.user.id });
    },

    updateProperty: async (_: any, args: { id: string; data: any }, context: AuthContext) => {
      if (!context.token) throw new Error("Authentication required");

      // Décoder le token et remplir context.user
      const decoded = JWT.Get(context.token) as { id?: string; Role?: string } | null;
      if (!decoded || !decoded.id) throw new Error("Invalid token");
      context.user = { id: decoded.id, Role: decoded.Role || "user" };

      // Vérifier si l’utilisateur est admin ou propriétaire
      const isAdmin = PropertyMiddleware.Verify(context.token);

      // Valider les données
      const validatedData = UpdatePropertyInputSchema.parse(args.data);

      // Récupérer la propriété
      const property = await propertyService.getPropertyById(args.id);
      if (!property) throw new Error("Property not found");

      // Vérifier les droits
      if (!isAdmin && property.ownerId !== context.user.id) {
        throw new Error("You are not authorized to update this property");
      }

      // Mettre à jour la propriété
      return await propertyService.updateProperty(args.id, validatedData);
    },

    deleteProperty: async (_: any, args: { id: string }, context: AuthContext) => {
      if (!context.token) throw new Error("Authentication required");

      // Décoder le token et remplir context.user
      const decoded = JWT.Get(context.token) as { id?: string; Role?: string } | null;
      if (!decoded || !decoded.id) throw new Error("Invalid token");
      context.user = { id: decoded.id, Role: decoded.Role || "user" };

      // Vérifier si l’utilisateur est admin ou propriétaire
      const isAdmin = PropertyMiddleware.Verify(context.token);

      // Récupérer la propriété
      const property = await propertyService.getPropertyById(args.id);
      if (!property) throw new Error("Property not found");

      // Vérifier les droits
      if (!isAdmin && property.ownerId !== context.user.id) {
        throw new Error("You are not authorized to delete this property");
      }

      // Supprimer la propriété
      return await propertyService.deleteProperty(args.id);
    },
  },
};
