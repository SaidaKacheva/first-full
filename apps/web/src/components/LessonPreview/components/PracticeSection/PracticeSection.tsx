'use client';

import {
  CHECK_MODE,
  checkAnswer,
  type AnswerResult,
  type CheckMode,
  type Exercise,
  type ExerciseAnswer,
} from '@strainer/shared';
import { useId, useState } from 'react';

import { Button } from '@/components/Button/Button';
import { correctAnswer, emptyAnswers } from '@/components/ExercisePlayer/common/helpers';
import { ExercisePlayer } from '@/components/ExercisePlayer/ExercisePlayer';

import styles from './PracticeSection.module.scss';

interface PracticeSectionProps {
  exercises: Exercise[];
  checkMode: CheckMode;
}

/** The lesson's exercises to solve, checked one by one or all at the end. Nothing is saved. */
export function PracticeSection({ exercises, checkMode }: PracticeSectionProps) {
  const titleId = useId();
  const [answers, setAnswers] = useState(() => emptyAnswers(exercises));
  const [results, setResults] = useState<Partial<Record<string, AnswerResult>>>({});
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(new Set());
  // "At the end" mode: all answers were checked together and are locked until "Try again".
  const [isAllChecked, setIsAllChecked] = useState(false);
  const isEach = checkMode === CHECK_MODE.EachExercise;

  function check(exercise: Exercise) {
    const answer = answers[exercise.id];
    if (!answer) return;
    setResults((current) => ({ ...current, [exercise.id]: checkAnswer(exercise, answer) }));
  }

  function changeAnswer(exerciseId: string, answer: ExerciseAnswer) {
    setAnswers((current) => ({ ...current, [exerciseId]: answer }));
    // A changed answer is not the one that was checked.
    setResults(({ [exerciseId]: _checked, ...rest }) => rest);
    setRevealed((current) => {
      if (!current.has(exerciseId)) return current;
      const next = new Set(current);
      next.delete(exerciseId);
      return next;
    });
  }

  function reveal(exercise: Exercise) {
    setAnswers((current) => ({ ...current, [exercise.id]: correctAnswer(exercise) }));
    setRevealed((current) => new Set(current).add(exercise.id));
  }

  function checkAll() {
    setResults(
      Object.fromEntries(
        exercises.flatMap((exercise) => {
          const answer = answers[exercise.id];
          return answer ? [[exercise.id, checkAnswer(exercise, answer)]] : [];
        }),
      ),
    );
    setIsAllChecked(true);
  }

  function tryAgain() {
    setAnswers(emptyAnswers(exercises));
    setResults({});
    setRevealed(new Set());
    setIsAllChecked(false);
  }

  const correctCount = Object.values(results).filter((result) => result?.isCorrect).length;

  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <h2 id={titleId} className={styles.title}>
        Practice
      </h2>
      {exercises.length === 0 ? (
        <p className={styles.muted}>No exercises yet.</p>
      ) : (
        <>
          <div className={styles.exercises}>
            {exercises.map((exercise) => {
              const answer = answers[exercise.id];
              if (!answer) return null;
              return (
                <ExercisePlayer
                  key={exercise.id}
                  exercise={exercise}
                  answer={answer}
                  result={results[exercise.id]}
                  isRevealed={revealed.has(exercise.id)}
                  isLocked={isAllChecked || revealed.has(exercise.id)}
                  onAnswerChange={(next) => changeAnswer(exercise.id, next)}
                  onCheck={isEach ? () => check(exercise) : undefined}
                  onReveal={() => reveal(exercise)}
                />
              );
            })}
          </div>
          {!isEach && (
            <div className={styles.summary}>
              <p className={styles.score} role="status">
                {isAllChecked && `${correctCount} of ${exercises.length} correct`}
              </p>
              {isAllChecked ? (
                <Button variant="secondary" onClick={tryAgain}>
                  Try again
                </Button>
              ) : (
                <Button onClick={checkAll}>Check answers</Button>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
