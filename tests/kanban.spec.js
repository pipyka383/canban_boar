const { test, expect } = require('@playwright/test');

async function createCard(page, title, description = '', priority = 'medium') {
  await page.getByTestId('add-card-btn').click();
  await page.getByTestId('card-title-input').fill(title);
  if (description) await page.getByTestId('card-description-input').fill(description);
  await page.getByTestId('card-priority-input').selectOption(priority);
  await page.getByTestId('save-btn').click();
}

test('Страница отображает три колонки', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'canban_boar' })).toBeVisible();
  await expect(page.getByTestId('column-todo')).toBeVisible();
  await expect(page.getByTestId('column-in-progress')).toBeVisible();
  await expect(page.getByTestId('column-done')).toBeVisible();
});

test('Пустая доска: счётчики 0, пустые состояния видны', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByTestId('empty-todo')).toBeVisible();
  await expect(page.getByTestId('empty-in-progress')).toBeVisible();
  await expect(page.getByTestId('empty-done')).toBeVisible();

  await expect(page.getByTestId('count-todo')).toHaveText('0');
  await expect(page.getByTestId('count-in-progress')).toHaveText('0');
  await expect(page.getByTestId('count-done')).toHaveText('0');

  await expect(page.getByTestId('card')).toHaveCount(0);
});

test('Создание карточки с заголовком, описанием и приоритетом', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('add-card-btn').click();
  await expect(page.getByTestId('card-dialog')).toBeVisible();

  await page.getByTestId('card-title-input').fill('Написать тесты');
  await page.getByTestId('card-description-input').fill('E2E');
  await page.getByTestId('card-priority-input').selectOption('high');
  await page.getByTestId('save-btn').click();

  await expect(page.getByTestId('card-dialog')).not.toBeVisible();

  const card = page.getByTestId('cards-todo').getByTestId('card');
  await expect(card).toHaveCount(1);
  await expect(card.getByTestId('card-title')).toHaveText('Написать тесты');
  await expect(card.getByTestId('card-description')).toHaveText('E2E');
  await expect(card.getByTestId('card-priority')).toHaveText('Высокий');

  await expect(page.getByTestId('count-todo')).toHaveText('1');
  await expect(page.getByTestId('count-in-progress')).toHaveText('0');
  await expect(page.getByTestId('count-done')).toHaveText('0');
});

test('Валидация: пустой заголовок не создаёт карточку', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('add-card-btn').click();
  await page.getByTestId('card-title-input').fill(' ');
  await page.getByTestId('card-description-input').fill('Описание');
  await page.getByTestId('save-btn').click();

  await expect(page.getByTestId('card-error')).toBeVisible();
  await expect(page.getByTestId('card-error')).toHaveText('Заголовок обязателен');
  await expect(page.getByTestId('card')).toHaveCount(0);
  await expect(page.getByTestId('card-dialog')).toBeVisible();
});

test('Отмена не создаёт карточку', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('add-card-btn').click();
  await page.getByTestId('card-title-input').fill('Черновик');
  await page.getByTestId('cancel-btn').click();

  await expect(page.getByTestId('card-dialog')).not.toBeVisible();
  await expect(page.getByTestId('card')).toHaveCount(0);

  await page.getByTestId('add-card-btn').click();
  await expect(page.getByTestId('card-title-input')).toHaveValue('');
});

test('Редактирование карточки', async ({ page }) => {
  await page.goto('/');
  await createCard(page, 'Старый заголовок', '', 'low');

  await page.getByTestId('cards-todo').getByTestId('card').getByTestId('edit-card').click();
  await expect(page.getByTestId('card-dialog')).toBeVisible();
  await expect(page.getByTestId('card-title-input')).toHaveValue('Старый заголовок');

  await page.getByTestId('card-title-input').fill('Новый заголовок');
  await page.getByTestId('card-priority-input').selectOption('high');
  await page.getByTestId('save-btn').click();

  const card = page.getByTestId('cards-todo').getByTestId('card');
  await expect(card).toHaveCount(1);
  await expect(card.getByTestId('card-title')).toHaveText('Новый заголовок');
  await expect(card.getByTestId('card-priority')).toHaveText('Высокий');
});

test('Удаление карточки', async ({ page }) => {
  await page.goto('/');
  await createCard(page, 'Первая');
  await createCard(page, 'Вторая');

  await page.getByTestId('cards-todo').getByTestId('card').filter({ hasText: 'Первая' })
    .getByTestId('delete-card').click();

  const card = page.getByTestId('cards-todo').getByTestId('card');
  await expect(card).toHaveCount(1);
  await expect(card.getByTestId('card-title')).toHaveText('Вторая');
  await expect(page.getByTestId('count-todo')).toHaveText('1');
});

test('Кнопка "Очистить всё"', async ({ page }) => {
  await page.goto('/');
  await createCard(page, 'Первая');
  await createCard(page, 'Вторая');

  await page.getByTestId('cards-todo').getByTestId('card').first().getByTestId('move-next').click();
  await page.getByTestId('clear-all').click();

  await expect(page.getByTestId('card')).toHaveCount(0);
  await expect(page.getByTestId('count-todo')).toHaveText('0');
  await expect(page.getByTestId('count-in-progress')).toHaveText('0');
  await expect(page.getByTestId('count-done')).toHaveText('0');
  await expect(page.getByTestId('empty-todo')).toBeVisible();
  await expect(page.getByTestId('empty-in-progress')).toBeVisible();
  await expect(page.getByTestId('empty-done')).toBeVisible();
});

test('Кнопка "→" двигает карточку вперёд', async ({ page }) => {
  await page.goto('/');
  await createCard(page, 'Задача');

  await page.getByTestId('cards-todo').getByTestId('card').getByTestId('move-next').click();

  await expect(page.getByTestId('cards-todo').getByTestId('card')).toHaveCount(0);
  await expect(page.getByTestId('cards-in-progress').getByTestId('card')).toHaveCount(1);
  await expect(page.getByTestId('cards-in-progress').getByTestId('card-title')).toHaveText('Задача');

  await expect(page.getByTestId('count-todo')).toHaveText('0');
  await expect(page.getByTestId('count-in-progress')).toHaveText('1');
  await expect(page.getByTestId('count-done')).toHaveText('0');
});

test('Кнопка "←" двигает карточку назад', async ({ page }) => {
  await page.goto('/');
  await createCard(page, 'Задача');

  await page.getByTestId('cards-todo').getByTestId('card').getByTestId('move-next').click();
  await page.getByTestId('cards-in-progress').getByTestId('card').getByTestId('move-next').click();
  await expect(page.getByTestId('cards-done').getByTestId('card')).toHaveCount(1);

  await page.getByTestId('cards-done').getByTestId('card').getByTestId('move-prev').click();

  await expect(page.getByTestId('cards-in-progress').getByTestId('card')).toHaveCount(1);
  await expect(page.getByTestId('count-in-progress')).toHaveText('1');
  await expect(page.getByTestId('count-done')).toHaveText('0');
});

test('На границах колонок кнопки перемещения скрыты', async ({ page }) => {
  await page.goto('/');
  await createCard(page, 'Задача');

  const todoCard = page.getByTestId('cards-todo').getByTestId('card');
  await expect(todoCard.getByTestId('move-prev')).toHaveCount(0);
  await expect(todoCard.getByTestId('move-next')).toHaveCount(1);

  await todoCard.getByTestId('move-next').click();

  const progressCard = page.getByTestId('cards-in-progress').getByTestId('card');
  await expect(progressCard.getByTestId('move-prev')).toHaveCount(1);
  await expect(progressCard.getByTestId('move-next')).toHaveCount(1);

  await progressCard.getByTestId('move-next').click();

  const doneCard = page.getByTestId('cards-done').getByTestId('card');
  await expect(doneCard.getByTestId('move-next')).toHaveCount(0);
  await expect(doneCard.getByTestId('move-prev')).toHaveCount(1);
});

test('Поиск по заголовку и описанию', async ({ page }) => {
  await page.goto('/');
  await createCard(page, 'Купить хлеб', 'Продукты');
  await createCard(page, 'Написать отчёт', 'Для работы');
  await createCard(page, 'Позвонить маме');

  await page.getByTestId('search').fill('хлеб');
  await expect(page.getByTestId('cards-todo').getByTestId('card')).toHaveCount(1);
  await expect(page.getByTestId('cards-todo').getByTestId('card-title')).toHaveText('Купить хлеб');

  await page.getByTestId('search').fill('работы');
  await expect(page.getByTestId('cards-todo').getByTestId('card')).toHaveCount(1);
  await expect(page.getByTestId('cards-todo').getByTestId('card-title')).toHaveText('Написать отчёт');

  await page.getByTestId('search').fill('');
  await expect(page.getByTestId('cards-todo').getByTestId('card')).toHaveCount(3);
});

test('Фильтр по приоритету', async ({ page }) => {
  await page.goto('/');
  await createCard(page, 'Высокая', '', 'high');
  await createCard(page, 'Средняя', '', 'medium');
  await createCard(page, 'Низкая', '', 'low');

  await page.getByTestId('filter-priority').selectOption('high');

  const card = page.getByTestId('cards-todo').getByTestId('card');
  await expect(card).toHaveCount(1);
  await expect(card.getByTestId('card-priority')).toHaveText('Высокий');

  await page.getByTestId('filter-priority').selectOption('');
  await expect(page.getByTestId('cards-todo').getByTestId('card')).toHaveCount(3);
});
