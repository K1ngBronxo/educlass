"use client";
import { StudyCard } from "@/components/tools";

import { createLibrary, defineComponent } from "@openuidev/react-lang";
import { z } from "zod/v4";
import { BarsView, CompareView, FlowView, GraphView, KeyIdeaView, NextView, QuickCheckView, WorkingView } from "@/components/visuals";
import { StudyText } from "@/components/study-text";

// What the tutor can draw. After any change here run `npm run openui`, which rewrites openui.spec.json for the server.
// Saved replies have no prop names, only positions: add new props at the end and never reorder them.

const Text = defineComponent({
  name: "Text",
  description: "One or two short paragraphs of plain speech. Light Markdown: **bold** and - lists. Maths in $...$.",
  props: z.object({ text: z.string() }),
  component: ({ props }) => <StudyText text={props.text ?? ""} className="max-w-[62ch] text-[17px]" />,
});

const KeyIdea = defineComponent({
  name: "KeyIdea",
  description: "The single sentence worth remembering, highlighted. At most one per reply.",
  props: z.object({ text: z.string() }),
  component: ({ props }) => <KeyIdeaView {...props} />,
});

const Step = defineComponent({
  name: "Step",
  description: "One line of working. does: what this step does, a few words. maths: LaTeX without $ signs. why: optional short reason.",
  props: z.object({ does: z.string(), maths: z.string(), why: z.string().optional() }),
  component: () => null,
});

const Working = defineComponent({
  name: "Working",
  description: "Numbered working for a calculation or proof, one Step per line.",
  props: z.object({ title: z.string(), steps: z.array(Step.ref) }),
  component: ({ props }) => <WorkingView title={props.title} steps={inner(props.steps)} />,
});

const Curve = defineComponent({
  name: "Curve",
  description: "A line on a Graph. name: its label. formula: plain text in x only, using + - * / ^ ( ) sqrt sin cos tan ln log exp abs pi. sin, cos and tan take radians.",
  props: z.object({ name: z.string(), formula: z.string() }),
  component: () => null,
});

const Mark = defineComponent({
  name: "Mark",
  description: "A labelled point on a Graph, such as a root, a turning point or a reading.",
  props: z.object({ label: z.string(), x: z.number(), y: z.number() }),
  component: () => null,
});

const Graph = defineComponent({
  name: "Graph",
  description: "Axes with up to three Curves drawn from xMin to xMax, and optional Marks. For functions, motion, demand and supply, and plotted readings.",
  props: z.object({
    title: z.string(),
    xLabel: z.string(),
    yLabel: z.string(),
    xMin: z.number(),
    xMax: z.number(),
    curves: z.array(Curve.ref),
    marks: z.array(Mark.ref).optional(),
  }),
  component: ({ props }) => <GraphView {...props} curves={inner(props.curves)} marks={inner(props.marks)} />,
});

const Bars = defineComponent({
  name: "Bars",
  description: "Compares up to eight amounts. unit: such as \"%\" or \"GH₵\", or \"\" for none. labels and values are the same length.",
  props: z.object({ title: z.string(), unit: z.string(), labels: z.array(z.string()), values: z.array(z.number()) }),
  component: ({ props }) => <BarsView {...props} />,
});

const Compare = defineComponent({
  name: "Compare",
  description: "A table for telling similar things apart. columns: two to four headings. rows: each a list of short cells, one per column.",
  props: z.object({ title: z.string(), columns: z.array(z.string()), rows: z.array(z.array(z.string())) }),
  component: ({ props }) => <CompareView {...props} />,
});

const Stage = defineComponent({
  name: "Stage",
  description: "One stage of a Flow. note: one short sentence.",
  props: z.object({ name: z.string(), note: z.string() }),
  component: () => null,
});

const Flow = defineComponent({
  name: "Flow",
  description: "A process or chain of causes in order, three to six Stages. For cycles, how a law is passed, or events that lead to each other.",
  props: z.object({ title: z.string(), stages: z.array(Stage.ref) }),
  component: ({ props }) => <FlowView title={props.title} stages={inner(props.stages)} />,
});

const QuickCheck = defineComponent({
  name: "QuickCheck",
  description: "One question the student taps to answer. options: three or four. answer: position of the correct option, counting from 0. why: one or two sentences shown afterwards.",
  props: z.object({ question: z.string(), options: z.array(z.string()), answer: z.number(), why: z.string() }),
  component: ({ props }) => <QuickCheckView {...props} />,
});

const ToolCard = defineComponent({
  name: "ToolCard",
  description: "Offer one interactive study tool. tool: calc, graph, lab, units, board, map, read, pdf, timer or sound. seed: plain formula for graph or calc, lines for map, passage for read, otherwise empty string.",
  props: z.object({ tool: z.string(), seed: z.string() }),
  component: ({ props }) => <StudyCard {...props} />,
});

const Next = defineComponent({
  name: "Next",
  description: "Two or three things the student can tap to say next, each under 45 characters. Always last.",
  props: z.object({ asks: z.array(z.string()) }),
  component: ({ props }) => <NextView {...props} />,
});

const Answer = defineComponent({
  name: "Answer",
  description: "The whole reply, top to bottom.",
  props: z.object({
    children: z.array(
      z.union([Text.ref, KeyIdea.ref, Working.ref, Graph.ref, Bars.ref, Compare.ref, Flow.ref, QuickCheck.ref, ToolCard.ref, Next.ref]),
    ),
  }),
  component: ({ props, renderNode }) => <div className="grid min-w-0 gap-5">{renderNode(props.children)}</div>,
});

/** The parts of a picture are data for it to draw, so take their props rather than rendering them. */
function inner<T>(nodes: unknown): T[] {
  if (!Array.isArray(nodes)) return [];
  return nodes.flatMap((n) => (n && typeof n === "object" && "props" in n && n.props ? [n.props as T] : []));
}

export const library = createLibrary({
  id: "educlass-tutor",
  root: "Answer",
  components: [Answer, Text, KeyIdea, Working, Step, Graph, Curve, Mark, Bars, Compare, Flow, Stage, QuickCheck, ToolCard, Next],
});
