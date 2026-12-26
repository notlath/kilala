import { expect, test } from 'vitest'
import { foodOf, mayContain, namesFood } from './food'

test.each([
  ['Shrimp', 'shrimp'], ['prawns', 'shrimp'], ['Hipon', 'shrimp'], ['Alimango', 'crab'], ['Mani', 'peanut'], ['Nuts', 'nut'], ['Tree nuts', 'nut'],
  ['Baboy', 'pork'], ['Baka', 'beef'], ['Isda', 'fish'], ['Gatas', 'dairy'], ['Itlog', 'egg'], ['Bagoong', 'shrimp'], ['  SEAFOOD ', 'seafood'],
])('%s is recognized', (entry, food) => {
  expect(foodOf(entry)).toBe(food)
})

test.each(['Halal only', 'No shrimp please', 'Nightshades', 'Spicy food', 'Shrimp and crab', ''])('"%s" is not recognized, so nothing is assumed', entry => {
  expect(foodOf(entry)).toBeNull()
})

test.each([
  ['Share a plate of Pad Thai', 'Shrimp'], ['Magluto ng kare-kare', 'Mani'], ['Magluto ng Kare Kare', 'Peanuts'], ['Add a little patis', 'Seafood'],
  ['Spaghetti carbonara', 'Pork'], ['Finish with tiramisu', 'Alcohol'], ['Bumili ng leche flan', 'Dairy'], ['Mag-kwek-kwek', 'Itlog'],
  ['Lumpiang Shanghai', 'Pork'], ['Tortang talong', 'Egg'], ['Isdang prito', 'Fish'],
  ['Lechong kawali', 'Pork'], ['Chicharong bulaklak', 'Baboy'], ['Hipong halabos', 'Shrimp'], ['Salmong inihaw', 'Isda'],
  ['Nilagang baka', 'Beef'], ['Sinigang na baka', 'Baka'], ['Mainit na sabaw ng baka', 'Beef'],
  ['Use toyo and vinegar', 'Gluten'], ['Order steamed prawns', 'Shellfish'], ['A bowl of jalapeño salsa', 'Jalapeno'],
])('"%s" may contain %s', (text, entry) => {
  expect(mayContain(text, [entry])).toBe(true)
})

test.each([
  ['Baka pwede kayong maglakad', 'Baka'], ['Baka gusto niya', 'Beef'], ['Pili ka ng kanta', 'Pili'], ['For the sake of time', 'Sake'], ['Bring sunscreen and a hamper', 'Ham'],
  ['Manicure muna', 'Mani'], ['Share mango sticky rice', 'Shrimp'], ['Cook the pasta together', 'Pork'],
])('"%s" is not taken for %s', (text, entry) => {
  expect(mayContain(text, [entry])).toBe(false)
})

test('a dislike counts by name only, a restriction also by dish', () => {
  expect(namesFood('Try the kimchi', ['Kimchi'])).toBe(true)
  expect(namesFood('Try the Pad thai', ['Shrimp'])).toBe(false)
  expect(mayContain('Try the Pad thai', ['Shrimp'])).toBe(true)
})
