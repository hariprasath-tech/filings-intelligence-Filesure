import mongoose from 'mongoose';

const companySchema = new mongoose.Schema(
  {
    note: { type: String, default: '' },
    company: { type: String, required: true, unique: true, trim: true },
    filings: { type: [mongoose.Schema.Types.Mixed], required: true, default: [] },
  },
  { timestamps: true }
);

export const Company =
  mongoose.models.Company || mongoose.model('Company', companySchema);
