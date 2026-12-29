import { anyApi, cronJobs } from "convex/server";

const crons = cronJobs();
crons.daily("clear unfinished uploads", { hourUTC: 2, minuteUTC: 17 }, anyApi.files.sweep);
crons.interval("expire chat", {minutes:10}, anyApi.connect.expire);
export default crons;
