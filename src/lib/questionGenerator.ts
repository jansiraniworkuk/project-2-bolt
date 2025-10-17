import { Question } from '../types';
import { settings } from '../config/settings';

// Utility functions for generating random numbers within ranges
const getRandomInt = (min: number, max: number) => 
  Math.floor(Math.random() * (max - min + 1)) + min;

// Function to shuffle array elements (for randomizing options)
const shuffleArray = <T>(array: T[]): T[] => {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
};

// Get place value name
const getPlaceValueName = (position: number): string => {
  const placeValues = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands', 'millions'];
  return placeValues[position] || `10^${position}`;
};

// Get ordinal number
const getOrdinalNumber = (n: number): string => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

// Generate questions for Place Value chapter
const generatePlaceValueQuestions = (): Question[] => {
  const questions: Question[] = [];

  for (let i = 0; i < settings.questions.countPerTest; i++) {
    const number = getRandomInt(10000, 999999);
    const numberStr = number.toString();
    const position = getRandomInt(0, numberStr.length - 1);
    const digit = numberStr[position];
    const placeValue = Math.pow(10, numberStr.length - 1 - position);
    const value = parseInt(digit) * placeValue;

    const wrongAnswers = new Set<string>();
    while (wrongAnswers.size < 3) {
      const wrongValue = value * Math.pow(10, getRandomInt(-2, 2));
      if (wrongValue !== value) {
        wrongAnswers.add(wrongValue.toString());
      }
    }

    const options = shuffleArray([value.toString(), ...Array.from(wrongAnswers)]);

    // Create question text with digit position
    const digitPosition = getOrdinalNumber(position + 1);
    const question = `What is the value of the ${digitPosition} digit (${digit}) from the left in the number ${number}?`;

    questions.push({
      id: `1.${i + 1}`,
      chapterId: 1,
      question,
      options,
      correctAnswer: value.toString(),
      difficulty: i < 1 ? 'basic' : i < 2 ? 'intermediate' : 'advanced',
      explanation: `The digit ${digit} is in the ${getPlaceValueName(numberStr.length - 1 - position)} place, so its value is ${digit} × ${placeValue} = ${value}`
    });
  }

  return questions;
};

// Generate questions for Order and Compare chapter
const generateOrderCompareQuestions = (): Question[] => {
  const questions: Question[] = [];

  for (let i = 0; i < settings.questions.countPerTest; i++) {
    const num1 = getRandomInt(1000, 999999);
    const num2 = getRandomInt(1000, 999999);
    const correctAnswer = num1 < num2 ? '<' : num1 > num2 ? '>' : '=';
    const options = ['<', '=', '>'];

    questions.push({
      id: `2.${i + 1}`,
      chapterId: 2,
      question: `Compare these numbers:\n${num1} ___ ${num2}`,
      options: shuffleArray(options),
      correctAnswer,
      difficulty: i < 1 ? 'basic' : i < 2 ? 'intermediate' : 'advanced',
      explanation: `${num1} ${correctAnswer} ${num2} because ${num1} is ${
        correctAnswer === '<' ? 'less than' : correctAnswer === '>' ? 'greater than' : 'equal to'
      } ${num2}`
    });
  }

  return questions;
};

// Main question generator function
export const generateQuestionsForChapter = (chapterId: number): Question[] => {
  switch (chapterId) {
    case 1:
      return generatePlaceValueQuestions();
    case 2:
      return generateOrderCompareQuestions();
    default:
      // Return default questions for unimplemented chapters
      return Array(settings.questions.countPerTest).fill(null).map((_, i) => ({
        id: `${chapterId}.${i + 1}`,
        chapterId,
        question: 'This is a sample question for this chapter. What is the correct answer?',
        options: ['Option A', 'Option B', 'Option C', 'Option D'],
        correctAnswer: 'Option A',
        difficulty: i < 1 ? 'basic' : i < 2 ? 'intermediate' : 'advanced',
        explanation: 'This is a sample explanation for the correct answer.'
      }));
  }
};