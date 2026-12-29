import { anyApi, cronJobs } from "convex/server";

const crons = cronJobs();
crons.daily("clear unfinished uploads", { hourUTC: 2, minuteUTC: 17 }, anyApi.files.sweep);
export default crons;
