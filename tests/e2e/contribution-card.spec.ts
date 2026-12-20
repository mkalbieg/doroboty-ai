import { test, expect, type Page } from "@playwright/test";

async function choose(page: Page, name: string) {
  await page.goto("/#/auth/sign-in");
  await page.getByRole("button", { name: `Wejdź jako ${name}`, exact: true }).click();
}
const answers = {
  own: "Sam zaprojektowałem proces zgłoszeń, agent przygotował szkice dokumentacji.",
  decision: "Wybrałem pilotaż na jednym zespole, bo ryzyko było najniższe.",
  verification: "Każdy szkic agenta porównywałem z pięcioma ręcznie sprawdzonymi zgłoszeniami.",
  mistake: "Pominąłem zgłoszenia bez opisu, zauważyłem je przy kontroli próbki.",
};

test("candidate adds a contribution card, employer rates it blind to the match score", async ({
  page,
}) => {
  await choose(page, "Anna Kowalska");
  await page.goto("/#/aplikuj/ai-product-manager");
  await page
    .getByLabel("Dlaczego pasujesz do tej roli?")
    .fill("Łączę produkt, dane i pracę z agentami AI od dwóch lat.");
  await expect(page.getByText("Uzupełnione: 0 z 5")).toBeVisible();
  await page.getByLabel(/Co zrobiłeś\(aś\) Ty, a co zrobił agent/).fill(answers.own);
  await page.getByLabel(/Jaką decyzję podjąłeś/).fill(answers.decision);
  await page.getByLabel(/Jak sprawdzałeś/).fill(answers.verification);
  await page.getByLabel(/Jaki błąd popełniłeś/).fill("krótki");
  await expect(page.getByText("Uzupełnione: 3 z 5")).toBeVisible();

  // A too short answer blocks submission and moves focus to the field.
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Wyślij aplikację", exact: true }).click();
  await expect(page.getByLabel(/Jaki błąd popełniłeś/)).toBeFocused();
  await expect(page.getByText(/Odpowiedź ma 6 znaków, minimum to 20/)).toBeVisible();

  await page.getByLabel(/Jaki błąd popełniłeś/).fill(answers.mistake);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Wyślij aplikację", exact: true }).click();
  await expect(page.getByText("Aplikacja została wysłana.", { exact: false })).toBeVisible();

  await choose(page, "Karolina Wiśniewska");
  await page.goto("/#/app/kandydaci");
  await expect(page.getByText("Przykład pracy z AI czeka na ocenę")).toBeVisible();
  await page.getByRole("link", { name: "Anna Kowalska", exact: true }).click();
  await expect(page.getByText(answers.own)).toBeVisible();
  await expect(page.getByText("brak odpowiedzi")).toBeVisible();
  await expect(page.getByText(/Match Score: \d+%/)).toHaveCount(0);
  const invite = page.getByRole("button", { name: "Zaproś na rozmowę", exact: true });
  await expect(page.getByRole("button", { name: "Odrzuć aplikację", exact: true })).toBeEnabled();
  await expect(invite).toBeDisabled();
  await expect(page.getByText("Zaproszenie będzie dostępne po zapisaniu oceny")).toBeVisible();

  await page.getByRole("button", { name: /Zapisz ocenę/ }).click();
  await expect(page.getByText("Wybierz ocenę dla kryterium „Wkład własny”.")).toBeVisible();
  for (const [group, option] of [
    ["Wkład własny", "3 · konkretnie"],
    ["Weryfikacja", "2 · częściowo"],
    ["Uczciwość o błędzie", "3 · konkretnie"],
    ["Czy wierzysz w opis kandydata?", "tak"],
  ] as const) {
    await page.getByRole("group", { name: group }).getByLabel(option).check();
  }
  await page.getByRole("button", { name: /Zapisz ocenę/ }).click();
  await expect(page.getByText("Match Score: 84%", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Twoja ocena przykładu pracy z AI" }),
  ).toBeFocused();

  // The saved review survives a reload and cannot be edited.
  await page.reload();
  await expect(page.getByText("Wkład własny: 3 z 3")).toBeVisible();
  await expect(page.getByRole("button", { name: /Zapisz ocenę/ })).toHaveCount(0);

  await expect(invite).toBeEnabled();
  await invite.click();
  await expect(page.locator(".record-stage")).toContainText("Zaproszenie na rozmowę");
  await page.reload();
  await expect(page.locator(".record-stage")).toContainText("Zaproszenie na rozmowę");

  // The measurement page is no longer in the employer navigation; open it by route.
  await page.goto("/#/app/pomiar");
  await expect(page.getByText("1 z 2 zgłoszeń", { exact: false })).toBeVisible();
  await expect(page.getByText("Mała próba (n = 0).").first()).toBeVisible();
});

test("an application without a card keeps the match score visible to the employer", async ({
  page,
}) => {
  await choose(page, "Karolina Wiśniewska");
  await page.goto("/#/app/kandydaci");
  await page.getByRole("link", { name: "Marek Nowak", exact: true }).click();
  await expect(page.getByText("Kandydat nie dodał przykładu pracy z AI.")).toBeVisible();
  await expect(page.locator(".record-meta")).toContainText("Match Score: 72%");
  await expect(page.getByRole("button", { name: /Zapisz ocenę/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Zaproś na rozmowę", exact: true })).toBeEnabled();
});

test("a criterion whose answer is empty is fixed at 1 and cannot be changed", async ({ page }) => {
  await choose(page, "Anna Kowalska");
  await page.goto("/#/aplikuj/ai-product-manager");
  await page
    .getByLabel("Dlaczego pasujesz do tej roli?")
    .fill("Łączę produkt, dane i pracę z agentami AI od dwóch lat.");
  await page.getByLabel(/Co zrobiłeś\(aś\) Ty, a co zrobił agent/).fill(answers.own);
  await page.getByLabel(/Jak sprawdzałeś/).fill(answers.verification);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Wyślij aplikację", exact: true }).click();
  await expect(page.getByText("Aplikacja została wysłana.", { exact: false })).toBeVisible();

  await choose(page, "Karolina Wiśniewska");
  await page.goto("/#/app/kandydaci");
  await page.getByRole("link", { name: "Anna Kowalska", exact: true }).click();
  const honesty = page.getByRole("group", { name: "Uczciwość o błędzie" });
  await expect(honesty.getByLabel("1 · brak dowodu")).toBeChecked();
  await expect(honesty.getByLabel("3 · konkretnie")).toBeDisabled();
  await expect(honesty.getByText(/Kandydat nie odpowiedział na to pytanie/)).toBeVisible();
  for (const [group, option] of [
    ["Wkład własny", "3 · konkretnie"],
    ["Weryfikacja", "3 · konkretnie"],
    ["Czy wierzysz w opis kandydata?", "częściowo"],
  ] as const) {
    await page.getByRole("group", { name: group }).getByLabel(option).check();
  }
  await page.getByRole("button", { name: /Zapisz ocenę/ }).click();
  await expect(page.getByText("Uczciwość o błędzie: 1 z 3")).toBeVisible();
});

test("measurement page can show clearly labelled synthetic sample data without storing it", async ({
  page,
}) => {
  await choose(page, "Karolina Wiśniewska");
  await page.goto("/#/app/pomiar");
  await expect(page.getByText("Mała próba (n = 0).").first()).toBeVisible();
  const before = await page.evaluate(() => localStorage.getItem("doroboty.prototype.v1"));
  await page.getByRole("button", { name: "Pokaż przykładowe dane" }).click();
  await expect(page.getByText("Dane syntetyczne.")).toBeVisible();
  await expect(page.getByText("50% vs 25%")).toBeVisible();
  await expect(page.getByText("Mała próba")).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("doroboty.prototype.v1"))).toBe(before);
  await page.getByRole("button", { name: "Wróć do moich danych" }).click();
  await expect(page.getByText("Dane syntetyczne.")).toHaveCount(0);
});
