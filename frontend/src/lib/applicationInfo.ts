import type { TopicName } from "./types";

/** Title, question and field of each real-life application (shared by the application card and the PDF). */
export interface ApplicationInfo {
  title: string;
  question: string;
  where: string;
}

export const APPLICATION_INFO: Record<TopicName, ApplicationInfo> = {
  fibonacci: {
    title: "Climbing stairs",
    question: "You can climb 1 or 2 steps at a time. In how many different ways can you climb n stairs?",
    where: "Robot / game movement · tiling a 2×n floor with dominoes",
  },
  catalan: {
    title: "Matching brackets in code",
    question: "How many valid ways are there to write n pairs of brackets? Every code editor and compiler checks this.",
    where: "Compilers · code editors · ways to bracket A·B·C·D",
  },
  derangements: {
    title: "Secret Santa",
    question: "Friends draw names from a hat. In how many ways does nobody draw their own name?",
    where: "Gift exchanges · peer-review assignment · shuffle testing",
  },
  hanoi: {
    title: "Backup rotation",
    question: "A company backs up every night onto a few drives. Which drive should it overwrite each day to keep both recent and old backups?",
    where: "Backup software (“Tower of Hanoi rotation”)",
  },
};
