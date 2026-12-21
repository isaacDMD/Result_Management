import type { TrackId } from "@/lib/tracks";

export type CatalogProblem = {
  track: TrackId;
  level: string;
  number: number;
  title: string;
  points: number;
  statement: string;
};

export const CONTEST_PROBLEMS: CatalogProblem[] = [
  { track: "facile", level: "Facile", number: 1, title: "Odd or even", points: 10, statement: "Lire un entier et afficher s'il est pair ou impair." },
  { track: "facile", level: "Facile", number: 2, title: "Max of three", points: 10, statement: "Lire trois entiers et afficher le plus grand." },
  { track: "facile", level: "Facile", number: 3, title: "Temperature conversion", points: 10, statement: "Convertir une température Celsius en Fahrenheit, arrondie à 1 décimale." },
  { track: "facile", level: "Facile", number: 4, title: "Sleep in", points: 10, statement: "Lire weekday et vacation, afficher True si l'on peut dormir." },
  { track: "facile", level: "Facile", number: 5, title: "Near hundred", points: 15, statement: "Afficher True si n est à moins de 10 de 100 ou de 200." },
  { track: "facile", level: "Facile", number: 6, title: "Reverse string", points: 15, statement: "Lire une chaîne et l'afficher inversée." },
  { track: "facile", level: "Facile", number: 7, title: "String repetition", points: 15, statement: "Répéter une chaîne s, n fois." },
  { track: "facile", level: "Facile", number: 8, title: "Count words", points: 20, statement: "Compter les mots d'une phrase séparés par des espaces." },
  { track: "facile", level: "Facile", number: 9, title: "Double characters", points: 20, statement: "Doubler chaque caractère de la chaîne lue." },
  { track: "facile", level: "Facile", number: 10, title: "Vowels and consonants", points: 20, statement: "Compter les voyelles et les consonnes." },
  { track: "facile", level: "Facile", number: 11, title: "Squirrel party", points: 20, statement: "La fête réussit entre 40 et 60 cigares, sauf le week-end." },
  { track: "facile", level: "Facile", number: 12, title: "Leap year", points: 20, statement: "Afficher True si l'année est bissextile." },
  { track: "facile", level: "Facile", number: 13, title: "Teen sum", points: 25, statement: "Sommer a, b, c en comptant certains teens pour 0." },
  { track: "facile", level: "Facile", number: 14, title: "Lucky sum", points: 25, statement: "Sommer a, b, c en ignorant 13 et les valeurs à sa droite." },
  { track: "facile", level: "Facile", number: 15, title: "Factorial", points: 25, statement: "Afficher n! pour 0 ≤ n ≤ 20." },
  { track: "facile", level: "Facile", number: 16, title: "Digit sum", points: 25, statement: "Afficher la somme des chiffres d'un nombre." },
  { track: "facile", level: "Facile", number: 17, title: "Bricks", points: 30, statement: "Dire si small et big bricks peuvent atteindre goal." },
  { track: "facile", level: "Facile", number: 18, title: "Sum of multiples", points: 30, statement: "Sommer les multiples de 3 ou 5 strictement inférieurs à N." },
  { track: "facile", level: "Facile", number: 19, title: "Palindrome", points: 35, statement: "Dire si la chaîne est un palindrome, hors casse et ponctuation." },
  { track: "facile", level: "Facile", number: 20, title: "Fibonacci", points: 35, statement: "Afficher le N-ième nombre de Fibonacci." },

  { track: "avance", level: "Intermédiaire", number: 1, title: "Prime check", points: 35, statement: "Dire si N est un nombre premier." },
  { track: "avance", level: "Intermédiaire", number: 2, title: "Remove duplicates", points: 35, statement: "Retirer les doublons en gardant le premier ordre d'apparition." },
  { track: "avance", level: "Intermédiaire", number: 3, title: "Second largest", points: 40, statement: "Afficher le deuxième plus grand distinct, ou None." },
  { track: "avance", level: "Intermédiaire", number: 4, title: "Decimal to binary", points: 40, statement: "Convertir un entier en binaire sans bin() ni format()." },
  { track: "avance", level: "Intermédiaire", number: 5, title: "GCD and LCM", points: 45, statement: "Afficher le PGCD et le PPCM séparés par un espace." },
  { track: "avance", level: "Intermédiaire", number: 6, title: "Sum of prime", points: 45, statement: "Sommer les nombres premiers inférieurs ou égaux à n." },
  { track: "avance", level: "Intermédiaire", number: 7, title: "Lists prime", points: 45, statement: "Afficher les nombres premiers jusqu'à n." },
  { track: "avance", level: "Intermédiaire", number: 8, title: "Perfect number", points: 50, statement: "Dire si n est un nombre parfait." },
  { track: "avance", level: "Intermédiaire", number: 9, title: "Armstrong number", points: 50, statement: "Dire si n est un nombre d'Armstrong." },
  { track: "avance", level: "Intermédiaire", number: 10, title: "Pascal's triangle", points: 55, statement: "Afficher les n premières lignes du triangle de Pascal." },
  { track: "avance", level: "Intermédiaire", number: 11, title: "Diagonal sum", points: 60, statement: "Sommer les deux diagonales d'une matrice n×n." },
  { track: "avance", level: "Intermédiaire", number: 12, title: "First unique character", points: 60, statement: "Afficher l'index du premier caractère unique, ou -1." },
  { track: "avance", level: "Intermédiaire", number: 13, title: "Words frequency", points: 65, statement: "Afficher le ou les mots les plus fréquents." },
  { track: "avance", level: "Intermédiaire", number: 14, title: "Two sum", points: 70, statement: "Afficher les indices de deux nombres dont la somme vaut la cible." },
  { track: "avance", level: "Intermédiaire", number: 15, title: "Anagrams", points: 75, statement: "Grouper les mots qui sont des anagrammes." },
  { track: "avance", level: "Difficile", number: 16, title: "Run-length encoding", points: 75, statement: "Compresser une chaîne, par exemple aaabccdddd en a3b1c2d4." },
  { track: "avance", level: "Difficile", number: 17, title: "Balanced parentheses", points: 80, statement: "Vérifier que les parenthèses sont équilibrées." },
  { track: "avance", level: "Difficile", number: 18, title: "Valid brackets", points: 85, statement: "Vérifier (), [] et {} avec le bon emboîtement." },
  { track: "avance", level: "Difficile", number: 19, title: "Roman numerals", points: 85, statement: "Convertir un entier de 1 à 3999 en chiffres romains." },
  { track: "avance", level: "Difficile", number: 20, title: "Nth prime", points: 90, statement: "Afficher le n-ième nombre premier." },
  { track: "avance", level: "Très difficile", number: 21, title: "Caesar cipher", points: 100, statement: "Chiffrer ou déchiffrer un texte par décalage de César." },
  { track: "avance", level: "Très difficile", number: 22, title: "Multiply by two", points: 100, statement: "Multiplier par deux sans opérateurs arithmétiques." },
  { track: "avance", level: "Très difficile", number: 23, title: "Addition without +", points: 110, statement: "Additionner deux entiers sans +, -, *, / ni %." },
  { track: "avance", level: "Très difficile", number: 24, title: "Knapsack", points: 130, statement: "Afficher la valeur maximale qui tient dans le sac." },
  { track: "avance", level: "Très difficile", number: 25, title: "Longest common subsequence", points: 140, statement: "Afficher la longueur de la plus longue sous-séquence commune." },
  { track: "avance", level: "Expert", number: 26, title: "FizzBuzz", points: 30, statement: "Afficher Fizz, Buzz ou FizzBuzz de 1 à n." },
  { track: "avance", level: "Expert", number: 27, title: "Multiplication", points: 180, statement: "Multiplier sans opérateurs arithmétiques." },
  { track: "avance", level: "Expert", number: 28, title: "N-Queens", points: 200, statement: "Compter les placements de n reines sans attaque." },
];
