'use client';

import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Chip,
  Link as MuiLink,
  SxProps,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Theme,
  Typography,
} from '@mui/material';
import { ExpandMore as ExpandMoreIcon } from '@mui/icons-material';
import { ReactNode } from 'react';
import { NoPrefetchLink as Link } from '@/components/NoPrefetchLink';
import { GameVersion } from '@/lib/db';
import { useTranslation } from '@/lib/simple-i18n';
import { thingCategoryPath } from '@/lib/thingCategories';
import {
  ByRecipeKind,
  ThingRecipe,
  ThingRecipeIngredient,
  ThingRecipeOutcome,
  ThingRecipeTarget,
} from '@/lib/thingRecipePage';

interface PageThing {
  version: GameVersion;
  selfId: string;
}

// The classes are styled here rather than on each element, as a list can have
// more than a hundred recipes.
const tableSx: SxProps<Theme> = (theme) => ({
  '& .MuiTableCell-root': { px: 1, verticalAlign: 'top' },
  '& td': { overflowWrap: 'anywhere' },
  '& ul': { listStyle: 'none', m: 0, p: 0 },
  '& .ingredients ul, & .facilities ul': {
    display: 'flex',
    flexDirection: 'column',
    gap: 0.75,
  },
  '& .ingredients li': {
    display: 'flex',
    alignItems: 'center',
    columnGap: 1.5,
  },
  '& .choices': {
    width: 'fit-content',
    minWidth: 'min(144px, 100%)',
    maxWidth: '100%',
    bgcolor: 'action.hover',
    borderRadius: 2,
    px: 1.25,
    py: 0.75,
  },
  '& .choicesLabel': {
    display: 'flex',
    alignItems: 'center',
    columnGap: 0.75,
    color: 'text.secondary',
    fontSize: '0.75rem',
  },
  '& .outcome': {
    display: 'flex',
    justifyContent: 'space-between',
    columnGap: 2,
  },
  '& .count': { whiteSpace: 'nowrap' },
  '& .optional': { ml: 0.75, height: 18, fontSize: '0.6875rem' },
  '& .matched, & .self': { fontWeight: 'bold' },
  // Each recipe is stacked, so that a narrow screen does not scroll sideways.
  [theme.breakpoints.down('sm')]: {
    '& table, & tbody': { display: 'block' },
    // Hidden from the sight only, to keep the column headers of the cells.
    '& thead': {
      position: 'absolute',
      width: '1px',
      height: '1px',
      overflow: 'hidden',
      clipPath: 'inset(50%)',
    },
    '& tbody tr': {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'flex-start',
      py: 1,
      borderBottom: 1,
      borderColor: 'divider',
    },
    '& tbody td': { display: 'block', border: 0, py: 0.5 },
    '& td.product': { flex: '1 1 0', minWidth: 0 },
    '& td.ingredients, & td.facilities': { flexBasis: '100%' },
    '& td[data-label]::before': {
      content: 'attr(data-label)',
      display: 'block',
      color: 'text.secondary',
      fontSize: '0.75rem',
    },
    // The empty alternative text keeps the label from being read twice, with
    // the column header.
    '@supports (content: "x" / "")': {
      '& td[data-label]::before': { content: 'attr(data-label) / ""' },
    },
    '& td.level::before': { display: 'inline', mr: 0.5 },
  },
});

function Target({
  version,
  target,
  className,
}: {
  version: GameVersion;
  target: ThingRecipeTarget;
  className?: string;
}) {
  const { language } = useTranslation();
  if (target.kind === 'text') {
    return <span className={className}>{target.name}</span>;
  }

  return (
    <MuiLink
      component={Link}
      className={className}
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

// The product, which is not linked when it is the thing of the page.
function Product({
  version,
  selfId,
  target,
}: PageThing & { target: ThingRecipeTarget }) {
  return target.kind === 'thing' && target.id === selfId ? (
    <span className="self">{target.name}</span>
  ) : (
    <Target version={version} target={target} />
  );
}

function Outcomes({
  version,
  selfId,
  outcomes,
}: PageThing & { outcomes: ThingRecipeOutcome[] }) {
  const { t } = useTranslation();

  return (
    <div className="choices">
      <span className="choicesLabel">{t.thing.recipeRandomOne}</span>
      <ul role="list">
        {outcomes.map(({ target, chance }) => (
          <li className="outcome" key={target.id}>
            <Product version={version} selfId={selfId} target={target} />
            <span className="count">{chance}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Ingredient({
  version,
  ingredient,
}: {
  version: GameVersion;
  ingredient: ThingRecipeIngredient;
}) {
  const { t } = useTranslation();
  const { candidates, count, optional } = ingredient;
  const targets = candidates.map((candidate, index) => (
    <Target
      key={index}
      version={version}
      target={candidate}
      className={candidate.matched && 'matched'}
    />
  ));
  const chip = optional && (
    <Chip
      className="optional"
      label={t.thing.recipeOptional}
      size="small"
      variant="outlined"
    />
  );

  return (
    <li>
      {candidates.length > 1 ? (
        <div className="choices">
          <span className="choicesLabel">
            {t.thing.recipeAnyOne}
            {chip}
          </span>
          <ul role="list">
            {targets.map((target) => (
              <li key={target.key}>{target}</li>
            ))}
          </ul>
        </div>
      ) : (
        <span>
          {targets}
          {chip}
        </span>
      )}
      {count > 1 && <span className="count">{`×${count}`}</span>}
    </li>
  );
}

function RecipeTable({
  version,
  selfId,
  recipes,
  showsFacilities,
}: PageThing & { recipes: ThingRecipe[]; showsFacilities: boolean }) {
  const { t } = useTranslation();
  const showsLevel = recipes.some(({ level }) => level !== null);

  // The roles are explicit as the narrow layout changes the display of the
  // table elements, which drops their implicit ones in some browsers.
  return (
    <TableContainer sx={tableSx}>
      <Table size="small" role="table">
        <TableHead role="rowgroup">
          <TableRow role="row">
            <TableCell role="columnheader" sx={{ width: '28%' }}>
              {t.thing.recipeProduct}
            </TableCell>
            {showsLevel && (
              <TableCell
                role="columnheader"
                sx={{ width: '10%', whiteSpace: 'nowrap' }}
              >
                {t.common.level}
              </TableCell>
            )}
            <TableCell role="columnheader">
              {t.thing.recipeIngredients}
            </TableCell>
            {showsFacilities && (
              <TableCell role="columnheader" sx={{ width: '25%' }}>
                {t.thing.recipeFacility}
              </TableCell>
            )}
          </TableRow>
        </TableHead>
        <TableBody role="rowgroup">
          {recipes.map((recipe, index) => (
            <TableRow key={index} role="row">
              <TableCell role="cell" className="product">
                {recipe.product && (
                  <Product
                    version={version}
                    selfId={selfId}
                    target={recipe.product}
                  />
                )}
                {recipe.quantity && (
                  <>
                    {' '}
                    <span className="count">{recipe.quantity}</span>
                  </>
                )}
                {recipe.outcomes.length > 0 && (
                  <Outcomes
                    version={version}
                    selfId={selfId}
                    outcomes={recipe.outcomes}
                  />
                )}
              </TableCell>
              {showsLevel && (
                <TableCell
                  role="cell"
                  className="level"
                  data-label={t.common.level}
                >
                  {recipe.level}
                </TableCell>
              )}
              <TableCell
                role="cell"
                className="ingredients"
                data-label={t.thing.recipeIngredients}
              >
                <ul role="list">
                  {/* Two slots can take the same ingredient, so the index is
                      the key. */}
                  {recipe.ingredients.map((ingredient, slot) => (
                    <Ingredient
                      key={slot}
                      version={version}
                      ingredient={ingredient}
                    />
                  ))}
                </ul>
              </TableCell>
              {showsFacilities && (
                <TableCell
                  role="cell"
                  className="facilities"
                  data-label={t.thing.recipeFacility}
                >
                  <ul role="list">
                    {recipe.facilities.map((facility) => (
                      <li key={facility.id}>
                        <Target version={version} target={facility} />
                      </li>
                    ))}
                  </ul>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function Section({
  heading,
  children,
}: {
  heading: string;
  children: ReactNode;
}) {
  return (
    <Box>
      <Typography
        variant="h6"
        component="h2"
        color="text.secondary"
        gutterBottom
      >
        {heading}
      </Typography>
      {children}
    </Box>
  );
}

function RecipeTablesByKind({
  version,
  selfId,
  recipes,
}: PageThing & { recipes: ByRecipeKind<ThingRecipe> }) {
  const { t } = useTranslation();
  const kinds: [string, ThingRecipe[]][] = [
    [t.thing.recipeCrafting, recipes.crafting],
    [t.thing.recipeProcessing, recipes.processing],
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {kinds.map(
        ([subheading, ofKind]) =>
          ofKind.length > 0 && (
            <Box key={subheading}>
              <Typography
                variant="subtitle1"
                component="h3"
                sx={{ fontWeight: 'bold' }}
              >
                {subheading}
              </Typography>
              <RecipeTable
                version={version}
                selfId={selfId}
                recipes={ofKind}
                showsFacilities
              />
            </Box>
          )
      )}
    </Box>
  );
}

export function ThingRecipeSection({
  heading,
  ...tables
}: PageThing & { heading: string; recipes: ByRecipeKind<ThingRecipe> }) {
  return (
    <Section heading={heading}>
      <RecipeTablesByKind {...tables} />
    </Section>
  );
}

export function ThingCollapsedSection({
  heading,
  children,
}: {
  heading: ReactNode;
  children: ReactNode;
}) {
  return (
    <Accordion
      slotProps={{
        heading: { component: 'h2' },
        transition: { unmountOnExit: true },
      }}
    >
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Typography variant="h6" component="span" color="text.secondary">
          {heading}
        </Typography>
      </AccordionSummary>
      <AccordionDetails>{children}</AccordionDetails>
    </Accordion>
  );
}

export function ThingUsesSection({
  heading,
  ...tables
}: PageThing & { heading: string; recipes: ByRecipeKind<ThingRecipe> }) {
  return (
    <ThingCollapsedSection heading={heading}>
      <RecipeTablesByKind {...tables} />
    </ThingCollapsedSection>
  );
}

export function ThingCraftableSection({
  version,
  selfId,
  heading,
  recipes,
}: PageThing & { heading: string; recipes: ThingRecipe[] }) {
  return (
    <Section heading={heading}>
      <RecipeTable
        version={version}
        selfId={selfId}
        recipes={recipes}
        showsFacilities={false}
      />
    </Section>
  );
}
