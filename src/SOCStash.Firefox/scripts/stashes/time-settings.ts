// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

export const idleKey = "stashIdleMinutes";
export const resumeKey = "resumeSettings";
export type ResumeSettings = {
  enabled: boolean;
  minutes: number;
  hosts: string[];
};

export function defaultResumeSettings(): ResumeSettings {
  return { enabled: true, minutes: 10, hosts: [] };
}

function validMinutes(value: unknown, maximum: number): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= maximum
  );
}

export function validIdleMinutes(value: unknown): value is number {
  return validMinutes(value, 1440);
}

export function validResumeMinutes(value: unknown): value is number {
  return validMinutes(value, 720);
}
