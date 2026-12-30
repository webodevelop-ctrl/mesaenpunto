import { expect, test } from "vitest";
import { parseMigration } from "./migrations";

test("separa los bloques up y down", () => {
  const sql =
    "-- up\nCREATE TABLE a (id int);\nCREATE TABLE b (id int);\n\n-- down\nDROP TABLE b;\nDROP TABLE a;\n";
  expect(parseMigration(sql)).toEqual({
    up: "CREATE TABLE a (id int);\nCREATE TABLE b (id int);",
    down: "DROP TABLE b;\nDROP TABLE a;",
  });
});

test.each([
  "CREATE TABLE a (id int);",
  "-- up\nSELECT 1;",
  "-- down\nSELECT 1;",
])("rechaza una migración incompleta: %j", (sql) => {
  expect(() => parseMigration(sql)).toThrow("-- up");
});
