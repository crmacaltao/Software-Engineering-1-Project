import { prisma } from "@/lib/prisma";

const SEPARATORS = String.raw`[\s\p{P}\p{S}]*`;
const WORD_BOUNDARY_START = String.raw`(?<![\p{L}\p{N}])`;
const WORD_BOUNDARY_END = String.raw`(?![\p{L}\p{N}])`;

function normalize(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

function characterPattern(character: string) {
  switch (character) {
    case "o":
    case "0":
      return "[o0]";
    case "i":
      return "[i1]";
    case "l":
      return "[l1]";
    case "1":
      return "[il1]";
    case "e":
    case "3":
      return "[e3]";
    case "a":
    case "4":
    case "@":
      return "[a4@]";
    case "s":
    case "5":
    case "$":
      return "[s5$]";
    default:
      return character;
  }
}

function createBlockedWordPattern(word: string) {
  const characters = [...normalize(word)].filter((character) =>
    /^[a-z0-9@$]$/.test(character),
  );

  if (characters.length === 0) {
    return null;
  }

  const pattern = characters
    .map(characterPattern)
    .join(SEPARATORS);

  return new RegExp(
    `${WORD_BOUNDARY_START}${pattern}${WORD_BOUNDARY_END}`,
    "u",
  );
}

export function findBlockedWords(text: string, blockedWords: string[]) {
  if (!text) {
    return [];
  }

  const normalizedText = normalize(text);
  return blockedWords.filter((word) => {
    const pattern = createBlockedWordPattern(word);
    return pattern?.test(normalizedText) ?? false;
  });
}

export async function checkText(text: string): Promise<string[]> {
  if (!text.trim()) {
    return [];
  }

  const blockedWords = await prisma.blockedWord.findMany({
    select: { word: true },
    orderBy: { word: "asc" },
  });

  return findBlockedWords(
    text,
    blockedWords.map(({ word }) => word),
  );
}
