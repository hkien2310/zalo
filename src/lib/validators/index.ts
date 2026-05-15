import { z } from 'zod';

export const paginationSchema = z.object({
  page: z.preprocess((val) => (val === null || val === '' ? undefined : val), z.coerce.number().min(1).default(1)),
  limit: z.preprocess((val) => (val === null || val === '' ? undefined : val), z.coerce.number().min(1).max(100).default(50)),
  search: z.preprocess((val) => (val === null || val === '' ? undefined : val), z.string().optional()),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const templateFormSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  content: z.string().min(1, 'Content is required'),
});

export const contactFormSchema = z.object({
  phoneNumber: z.string().min(1, 'Phone number is required'),
  name: z.string().optional(),
  note: z.string().optional(),
});

export const zaloAccountFormSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  phoneNumber: z.string().min(1, 'Phone number is required'),
  dailyLimit: z.coerce.number().min(1).default(50),
  credentials: z.object({
    cookie: z.string().min(1, 'Cookie is required'),
    imei: z.string().min(1, 'IMEI is required'),
    userAgent: z.string().min(1, 'User Agent is required'),
  }),
});

export const loopConfigSchema = z.object({
  intervalDays: z.coerce.number().min(1).max(365),
  isActive: z.boolean(),
});
