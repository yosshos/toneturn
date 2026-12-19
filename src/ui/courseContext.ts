// The active course for the app chrome (top bar, sidebar): provided once in App, read where the course button sits.
import { createContext, useContext } from 'react';
import type { CourseId } from '../engine/courses';
import type { TrackId } from '../engine/styles';

export interface CourseCtx {
  active: CourseId;
  mine: CourseId[];
  open: () => void;
  /** 0.67: the Ear course's exam-prep mode (Settings.examPrep) and its switch. */
  examPrep: boolean;
  setExamPrep: (on: boolean) => void;
  /** SPEC-JAZZ-FOLD: the jazz pack is open in the active course (background, climbing, an instrument choice, focus). */
  jazzOn: boolean;
  /** SPEC-JAZZ-FOLD §4, SPEC-COURSE-ENTRY §4 item 6: the active course's jazz focus, derived from its record (Ear: the jazz
   *  extra; another course: jazz as its chosen main style). */
  jazzFocus: boolean;
  /** The learner's own tracks on the active course (the course record, tracks.ts); absent = a course without tracks. Every
   *  list that offers track content (games, Practice places, Repertoire) reads it. */
  tracks?: TrackId[];
}
export const CourseContext = createContext<CourseCtx>({ active: 'ear', mine: ['ear'], open: () => {}, examPrep: false, setExamPrep: () => {}, jazzOn: false, jazzFocus: false });
export const useCourse = () => useContext(CourseContext);
