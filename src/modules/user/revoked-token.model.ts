import { model, Schema } from 'mongoose';

export type RevokedTokenEntity = {
  tokenId: string;
  expiresAt: Date;
};

const revokedTokenSchema = new Schema<RevokedTokenEntity>(
  {
    tokenId: {
      type: String,
      required: true,
      unique: true,
    },

    expiresAt: {
      type: Date,
      required: true,
      expires: 0,
    },
  },
  {
    collection: 'revoked_tokens',
  },
);

export const RevokedTokenModel = model<RevokedTokenEntity>(
  'RevokedToken',
  revokedTokenSchema,
);
