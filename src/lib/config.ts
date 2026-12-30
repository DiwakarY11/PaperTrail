import { z } from "zod";
export const APP_TODAY = z.iso
  .date()
  .parse(process.env.APP_TODAY ?? "2027-01-11");
