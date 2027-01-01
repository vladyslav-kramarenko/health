import test from 'node:test';
import assert from 'node:assert/strict';
import {tr,languages} from '../public/i18n.js';
test('Three interface languages translate static and dynamic labels without changing originals',()=>{
 assert.deepEqual(languages,['ru','en','uk']);
 assert.equal(tr('Мой дневник здоровья','ru'),'Мой дневник здоровья');
 assert.equal(tr('Мой дневник здоровья','en'),'My health journal');
 assert.equal(tr('Мой дневник здоровья','uk'),'Мій щоденник здоров’я');
 assert.equal(tr('30 дней','en'),'30 days');
 assert.equal(tr('30 дней','uk'),'30 днів');
 assert.equal(tr(' кг','en'),' kg');
 assert.equal(tr(' Google Sheets · Обновлено ','uk'),' Google Sheets · Оновлено ');
 assert.equal(tr('Незнакомая исходная заметка','en'),'Незнакомая исходная заметка');
});
