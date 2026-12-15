import { expect, test } from '@playwright/test'

// Smoke tests sans backend : rendu des pages publiques + guard auth.
// Le parcours complet (login → demande → mission) nécessite la stack Docker
// et fera l'objet d'une spec dédiée quand l'API tourne.

test.describe('Pages publiques', () => {
  test('la page connexion affiche le formulaire', async ({ page }) => {
    await page.goto('/connexion')
    await expect(page.getByRole('heading', { name: /Bienvenue/i })).toBeVisible()
    await expect(page.locator('#email, input[type="email"]').first()).toBeVisible()
    await expect(page.locator('input[type="password"]').first()).toBeVisible()
    await expect(page.getByRole('button', { name: /Se connecter/i })).toBeVisible()
  })

  test('la page inscription affiche les champs', async ({ page }) => {
    await page.goto('/inscription')
    await expect(page.locator('form')).toBeVisible()
    await expect(page.locator('input[type="email"], input[name="email"]').first()).toBeVisible()
  })
})

test.describe('Guard auth', () => {
  test('une route protégée redirige vers /connexion sans token', async ({ page }) => {
    await page.goto('/missions')
    await expect(page).toHaveURL(/\/connexion$/)
  })

  test('une route inconnue redirige vers /connexion', async ({ page }) => {
    await page.goto('/nimportequoi')
    await expect(page).toHaveURL(/\/connexion$/)
  })
})
