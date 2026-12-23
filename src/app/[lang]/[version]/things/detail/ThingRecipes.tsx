'use client';

import {
  Box,
  Link as MuiLink,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { Fragment } from 'react';
import { NoPrefetchLink as Link } from '@/components/NoPrefetchLink';
import { GameVersion } from '@/lib/db';
import { useTranslation } from '@/lib/simple-i18n';
import { thingCategoryPath } from '@/lib/thingCategories';
import {
  ByRecipeKind,
  ThingCraftable,
  ThingRecipe,
  ThingRecipeIngredient,
  ThingRecipeOutcome,
  ThingRecipeTarget,
} from '@/lib/thingRecipePage';

function Target({
  version,
  target,
}: {
  version: GameVersion;
  target: ThingRecipeTarget;
}) {
  const { language } = useTranslation();
  if (target.kind === 'text') return target.name;

  return (
    <MuiLink
      component={Link}
      href={
        target.kind === 'thing'
          ? `/${language}/${version}/things/${encodeURIComponent(target.id)}`
          : thingCategoryPath(language, version, target.id)
      }
      underline="hover"
    >
      {target.name}
    </MuiLink>
  );
}

function Alternatives({
  version,
  targets,
}: {
  version: GameVersion;
  targets: ThingRecipeTarget[];
}) {
  return targets.map((target, index) => (
    <Fragment key={index}>
      {index > 0 && ' / '}
      <Target version={version} target={target} />
    </Fragment>
  ));
}

function Outcomes({
  version,
  outcomes,
}: {
  version: GameVersion;
  outcomes: ThingRecipeOutcome[];
}) {
  const { t } = useTranslation();

  return (
    <>
      {t.thing.recipeRandomOne}
      {outcomes.map(({ target, chance }, index) => (
        <Fragment key={target.id}>
          {index > 0 && ' / '}
          <Target version={version} target={target} />
          {` (${chance})`}
        </Fragment>
      ))}
    </>
  );
}

function Ingredients({
  version,
  ingredients,
}: {
  version: GameVersion;
  ingredients: ThingRecipeIngredient[];
}) {
  const { t } = useTranslation();
  // Two slots can take the same ingredient, so the index is the key.
  return ingredients.map((ingredient, index) => (
    <Fragment key={index}>
      {index > 0 && t.thing.recipeSeparator}
      {/* The count and "optional" are of all the alternatives, so they are
          bracketed to keep those off the last one. */}
      {ingredient.candidates.length > 1 &&
      (ingredient.count > 1 || ingredient.optional) ? (
        <>
          [
          <Alternatives version={version} targets={ingredient.candidates} />]
        </>
      ) : (
        <Alternatives version={version} targets={ingredient.candidates} />
      )}
      {ingredient.count > 1 && ` ×${ingredient.count}`}
      {ingredient.optional && t.thing.recipeOptional}
    </Fragment>
  ));
}

function Recipe({
  version,
  recipe,
}: {
  version: GameVersion;
  recipe: ThingRecipe;
}) {
  const { t } = useTranslation();

  return (
    <Box
      component="dl"
      sx={{
        display: 'grid',
        gridTemplateColumns: 'max-content 1fr',
        columnGap: 2,
        rowGap: 0.5,
        m: 0,
        '& dt': { color: 'text.secondary' },
        '& dd': { m: 0, minWidth: 0, overflowWrap: 'anywhere' },
      }}
    >
      <Typography component="dt">{t.thing.recipeFacility}</Typography>
      <Typography component="dd">
        <Alternatives version={version} targets={recipe.facilities} />
      </Typography>
      {(recipe.variant || recipe.outcomes.length > 0) && (
        <>
          <Typography component="dt">{t.thing.recipeProduct}</Typography>
          <Typography component="dd">
            {recipe.outcomes.length > 0 ? (
              <Outcomes version={version} outcomes={recipe.outcomes} />
            ) : (
              recipe.variant
            )}
          </Typography>
        </>
      )}
      {recipe.quantity && (
        <>
          <Typography component="dt">{t.thing.recipeQuantity}</Typography>
          <Typography component="dd">{recipe.quantity}</Typography>
        </>
      )}
      <Typography component="dt">{t.thing.recipeIngredients}</Typography>
      <Typography component="dd">
        <Ingredients version={version} ingredients={recipe.ingredients} />
      </Typography>
    </Box>
  );
}

export function ThingRecipeSection({
  version,
  recipes,
}: {
  version: GameVersion;
  recipes: ByRecipeKind<ThingRecipe>;
}) {
  const { t } = useTranslation();
  const kinds: [string, ThingRecipe[]][] = [
    [t.thing.recipeCrafting, recipes.crafting],
    [t.thing.recipeProcessing, recipes.processing],
  ];

  return (
    <Box>
      <Typography
        variant="h6"
        component="h2"
        color="text.secondary"
        gutterBottom
      >
        {t.thing.recipesHeading}
      </Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {kinds.map(
          ([heading, ofKind]) =>
            ofKind.length > 0 && (
              <Box
                key={heading}
                sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
              >
                <Typography
                  variant="subtitle1"
                  component="h3"
                  sx={{ fontWeight: 'bold' }}
                >
                  {heading}
                </Typography>
                {ofKind.map((recipe, index) => (
                  <Recipe key={index} version={version} recipe={recipe} />
                ))}
              </Box>
            )
        )}
      </Box>
    </Box>
  );
}

export function ThingCraftableSection({
  version,
  heading,
  craftables,
}: {
  version: GameVersion;
  heading: string;
  craftables: ThingCraftable[];
}) {
  const { t } = useTranslation();
  const showsLevel = craftables.some(({ level }) => level !== null);

  return (
    <Box>
      <Typography
        variant="h6"
        component="h2"
        color="text.secondary"
        gutterBottom
      >
        {`${heading} (${craftables.length})`}
      </Typography>
      <TableContainer>
        <Table size="small" sx={{ '& .MuiTableCell-root': { px: 1 } }}>
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: '40%' }}>
                {t.thing.craftableItem}
              </TableCell>
              {showsLevel && (
                <TableCell sx={{ whiteSpace: 'nowrap' }}>
                  {t.common.level}
                </TableCell>
              )}
              <TableCell>{t.thing.recipeIngredients}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {craftables.map((craftable, index) => (
              <TableRow key={index}>
                <TableCell sx={{ overflowWrap: 'anywhere' }}>
                  {craftable.product && (
                    <Target version={version} target={craftable.product} />
                  )}
                  {craftable.quantity && ` ${craftable.quantity}`}
                  {craftable.outcomes.length > 0 && (
                    <Box>
                      <Outcomes
                        version={version}
                        outcomes={craftable.outcomes}
                      />
                    </Box>
                  )}
                </TableCell>
                {showsLevel && <TableCell>{craftable.level}</TableCell>}
                <TableCell sx={{ overflowWrap: 'anywhere' }}>
                  <Ingredients
                    version={version}
                    ingredients={craftable.ingredients}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
