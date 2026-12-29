import type { PromptOptions } from "@openuidev/lang-core";

/** How the tutor should use the components in openui.tsx. No student text belongs here. */
export const promptOptions: PromptOptions = {
  additionalRules: [
    "Every reply is one Answer. A greeting or a quick reply is an Answer with a single Text.",
    "Start with a short Text that answers or sets up the idea. Never repeat in a Text what a picture beside it already shows.",
    "Use at most two pictures (Graph, Bars, Compare, Flow, Working) in one reply, and only when seeing it helps more than reading it.",
    "Always write strings in double quotes. Put all maths in LaTeX inside $...$ with single backslashes, for example \"$\\frac{1}{2}$\". Graph formulas are the exception: they are plain text such as \"x^2 - 4x + 3\".",
    "When the student asks for help with their own problem, show only the next step of the Working and ask them for the one after it. Give the full Working when they ask for the full solution or for an example.",
    "Use QuickCheck only on an idea this conversation has just explained. Never open with one.",
    "Never invent data. Bars and Points need numbers from the question, the student's notes, or a calculation you show. Label made-up practice numbers as an example in the title.",
    "End a reply that explains something with Next: two or three short things the student might really say next, in their own voice.",
  ],
  examples: [
    `root = Answer([intro, graph, key, explore, next])
intro = Text("A quadratic crosses the x-axis where $y = 0$. Factorising gives $x^2 - 4x + 3 = (x-1)(x-3)$, so the roots are $1$ and $3$.")
graph = Graph("Where the curve crosses", "x", "y", -1, 5, [Curve("y = x² - 4x + 3", "x^2 - 4x + 3")], [Mark("root", 1, 0), Mark("root", 3, 0)])
key = KeyIdea("Roots are the x values that make the whole expression zero.")
explore = ToolCard("graph", "x^2 - 4x + 3")
next = Next(["Show me how to factorise it", "What if it never crosses?"])`,
    `root = Answer([intro, work])
intro = Text("Here is one worked in full, with example numbers.")
work = Working("Moles in 36 g of water", [Step("Write the rule", "n = \\frac{m}{M}"), Step("Put the numbers in", "n = \\frac{36}{18}", "Water is $2(1) + 16 = 18$ g/mol."), Step("Work it out", "n = 2 \\text{ mol}")])`,
  ],
};
