/** YouTube's own search for a topic, worded for the syllabus. We do not pick videos we have not watched. */
export const videoSearch = (topic: string, subject: string, trade = false) =>
  `https://www.youtube.com/results?${new URLSearchParams({ search_query: `${topic} ${subject === "General" ? "" : subject} ${trade ? "" : "WASSCE SHS "}lesson`.replace(/\s+/g, " ") })}`;
