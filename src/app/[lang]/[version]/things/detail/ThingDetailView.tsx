'use client';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Divider,
  Link as MuiLink,
  Paper,
  Typography,
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  ExpandMore as ExpandMoreIcon,
  Inventory2 as InventoryIcon,
} from '@mui/icons-material';
import { Fragment, ReactNode, useEffect, useMemo } from 'react';
import RawDataTable from '@/components/RawDataTable';
import { NoPrefetchLink as Link } from '@/components/NoPrefetchLink';
import { GameVersion } from '@/lib/db';
import { useTranslation } from '@/lib/simple-i18n';
import { thingCategoryPath } from '@/lib/thingCategories';
import {
  thingDetail,
  thingMetaDescription,
  thingPageUrl,
} from '@/lib/thingPage';
import { ByRecipeKind, ThingRecipe } from '@/lib/thingRecipePage';
import { ArchivedTables } from '@/lib/thingTables';
import ThingPlacementSection from './ThingPlacementSection';
import {
  ThingCraftableSection,
  ThingRecipeSection,
  ThingUsesSection,
} from './ThingRecipes';

interface ThingDetailViewProps {
  version: GameVersion;
  id: string;
  archived?: ArchivedTables;
}

// The thing tables of the version must be registered before this renders.
export default function ThingDetailView({
  version,
  id,
  archived,
}: ThingDetailViewProps) {
  const { t, language } = useTranslation();
  const detail = useMemo(
    () => thingDetail(version, id, language),
    [version, id, language]
  );
  const name = detail?.name;

  useEffect(() => {
    if (name) {
      document.title = `${name} - ${t.common.title}`;
    }
  }, [name, t.common.title]);

  // Only EA pages are indexed. Their prerendered HTML is shared by every item,
  // so it has no description or canonical URL, and React moves these into the
  // head.
  const headTags =
    version === 'EA' &&
    (detail ? (
      <>
        <meta
          name="description"
          content={thingMetaDescription(detail, language)}
        />
        <link rel="canonical" href={thingPageUrl(language, detail.id)} />
      </>
    ) : (
      <meta name="robots" content="noindex" />
    ));

  const backButton = (
    <Button
      component={Link}
      href={`/${language}/${version}/things`}
      startIcon={<ArrowBackIcon />}
      sx={{ mb: 3 }}
      variant="outlined"
    >
      {t.common.backToThings}
    </Button>
  );

  if (!detail) {
    return (
      <Box sx={{ p: 3 }}>
        {headTags}
        {backButton}
        <Alert severity="warning">{t.common.notFound}</Alert>
      </Box>
    );
  }

  const { info } = detail;
  const categoryValue: ReactNode =
    info.categoryPath.length > 0
      ? info.categoryPath.map((step, index) => (
          <Fragment key={step.id}>
            {index > 0 && ' > '}
            <MuiLink
              component={Link}
              href={thingCategoryPath(language, version, step.id)}
              underline="hover"
            >
              {step.name}
            </MuiLink>
          </Fragment>
        ))
      : info.categoryLabel;
  const { disassembly } = info;
  const disassemblyValue: ReactNode = (() => {
    switch (disassembly?.kind) {
      case 'impossible':
        return t.thing.disassemblyImpossible;
      case 'none':
        return t.thing.disassemblyNone;
      case 'base':
        return t.thing.disassemblyBase;
      case 'thing':
        return (
          <>
            <MuiLink
              component={Link}
              href={`/${language}/${version}/things/${encodeURIComponent(disassembly.id)}`}
              underline="hover"
            >
              {disassembly.name}
            </MuiLink>
            {` (${disassembly.chance})`}
          </>
        );
      case 'cookieOrCake':
        return (
          <>
            {disassembly.categories.map((category, index) => (
              <Fragment key={category.id}>
                {index > 0 && ' / '}
                {category.linked ? (
                  <MuiLink
                    component={Link}
                    href={thingCategoryPath(language, version, category.id)}
                    underline="hover"
                  >
                    {category.name}
                  </MuiLink>
                ) : (
                  category.name
                )}
              </Fragment>
            ))}
            {` (${disassembly.chance})`}
          </>
        );
    }
  })();
  const countOf = (recipes: ByRecipeKind<ThingRecipe>) =>
    recipes.crafting.length + recipes.processing.length;
  const { variations, recipes, uses, craftables, recipeHeadings } = detail;
  const thing = { version, selfId: detail.id };
  const sections: [string, ReactNode][] = [
    [
      'variations',
      variations.length > 0 && (
        <Box>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            {`${detail.variationsHeading} (${variations.length})`}
          </Typography>
          <Box
            component="ul"
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'repeat(2, minmax(0, 1fr))',
                sm: 'repeat(4, minmax(0, 1fr))',
              },
              gap: 2,
              m: 0,
              p: 0,
              listStyle: 'none',
              overflowWrap: 'anywhere',
            }}
          >
            {variations.map((variation) => (
              <Typography component="li" variant="body1" key={variation.id}>
                <MuiLink
                  component={Link}
                  href={`/${language}/${version}/things/${encodeURIComponent(variation.id)}`}
                  underline="hover"
                >
                  {variation.name}
                </MuiLink>
              </Typography>
            ))}
          </Box>
        </Box>
      ),
    ],
    [
      'makes',
      countOf(recipes) > 0 && (
        <ThingRecipeSection
          {...thing}
          heading={recipeHeadings.makes}
          recipes={recipes}
        />
      ),
    ],
    [
      'uses',
      countOf(uses) > 0 && (
        // The page is not remounted on moving to another thing, so the key
        // resets the expanded state.
        <ThingUsesSection
          key={detail.id}
          {...thing}
          heading={`${recipeHeadings.uses} (${countOf(uses)})`}
          recipes={uses}
        />
      ),
    ],
    ...(['crafting', 'processing'] as const).map(
      (kind): [string, ReactNode] => [
        kind,
        craftables[kind].length > 0 && (
          <ThingCraftableSection
            {...thing}
            heading={`${recipeHeadings[kind]} (${craftables[kind].length})`}
            recipes={craftables[kind]}
          />
        ),
      ]
    ),
  ];
  const hasDescription = [
    detail.flavor,
    detail.lines,
    detail.enchants,
    detail.addedTraits,
  ].some(({ length }) => length > 0);
  const infoItems = (
    [
      [t.thing.category, categoryValue],
      [
        t.thing.template,
        info.template && (
          <MuiLink
            component={Link}
            href={`/${language}/${version}/things/${encodeURIComponent(info.template.id)}`}
            underline="hover"
          >
            {info.template.name}
          </MuiLink>
        ),
      ],
      [t.thing.weight, info.weightText],
      [t.thing.material, info.materialName],
      [t.thing.value, info.value?.toLocaleString()],
      [t.common.level, `${info.level}`],
      [t.thing.chance, info.chance?.toLocaleString()],
      ...info.extras.map(({ label, value }): [string, ReactNode] => [
        label,
        value,
      ]),
      ...(info.stats
        ? ([
            [info.statLabels.dmg, info.stats.dmg],
            [info.statLabels.hit, `${info.stats.hit}`],
            [info.statLabels.dv, `${info.stats.dv}`],
            [info.statLabels.pv, `${info.stats.pv}`],
            [info.statLabels.pen, `${info.stats.penetration}%`],
          ] satisfies [string, ReactNode][])
        : []),
      [t.thing.disassembly, disassemblyValue],
      [t.thing.craftSkill, info.craftSkill],
    ] satisfies [string, ReactNode][]
  ).filter(([, value]) => value !== undefined);

  return (
    <Container maxWidth="md">
      {headTags}
      <Box sx={{ my: 4 }}>
        {backButton}

        <Paper elevation={2} sx={{ p: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
            <InventoryIcon sx={{ mr: 2, fontSize: 40 }} />
            <Typography variant="h3" component="h1">
              {detail.name}
            </Typography>
          </Box>

          {detail.chips.length > 0 && (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {detail.chips.map((chip) => (
                <Chip key={chip} label={chip} size="small" variant="outlined" />
              ))}
            </Box>
          )}

          {hasDescription && <Divider sx={{ my: 3 }} />}

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {detail.flavor && (
              <Typography variant="body1" sx={{ fontStyle: 'italic' }}>
                {detail.flavor}
              </Typography>
            )}

            {detail.lines.length > 0 && (
              <Box>
                {detail.lines.map((line) => (
                  <Typography key={line} variant="body1">
                    {line}
                  </Typography>
                ))}
              </Box>
            )}

            {detail.enchants.length > 0 && (
              <Box>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  {t.thing.enchantsHeading}
                </Typography>
                <Box component="ul" sx={{ m: 0, pl: 3 }}>
                  {detail.enchants.map((enchant) => (
                    <Typography
                      component="li"
                      variant="body1"
                      key={enchant}
                      sx={{ mb: 0.5 }}
                    >
                      {enchant}
                    </Typography>
                  ))}
                </Box>
              </Box>
            )}

            {detail.addedTraits.length > 0 && (
              <Box>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  {detail.addedTraitsHeading}
                </Typography>
                <Box component="ul" sx={{ m: 0, pl: 3 }}>
                  {detail.addedTraits.map((trait, index) => (
                    <Typography
                      component="li"
                      variant="body1"
                      key={`${index}-${trait}`}
                      sx={{ mb: 0.5 }}
                    >
                      {trait}
                    </Typography>
                  ))}
                </Box>
              </Box>
            )}

            <Divider sx={{ my: 3 }} />

            <Box>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                {t.common.basicInfo}
              </Typography>
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: 'repeat(2, 1fr)',
                    sm: 'repeat(4, 1fr)',
                  },
                  gap: 2,
                }}
              >
                {infoItems.map(([label, value]) => (
                  <Box key={label}>
                    <Typography variant="body2" color="text.secondary">
                      {label}
                    </Typography>
                    <Typography variant="body1">{value}</Typography>
                  </Box>
                ))}
              </Box>
            </Box>

            <ThingPlacementSection
              version={version}
              id={detail.id}
              archived={archived}
            />

            {sections.map(
              ([key, section]) =>
                section && (
                  <Fragment key={key}>
                    <Divider sx={{ my: 3 }} />
                    {section}
                  </Fragment>
                )
            )}

            <Divider sx={{ my: 3 }} />

            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="h6" color="text.secondary">
                  {t.common.rawData}
                </Typography>
              </AccordionSummary>
              <AccordionDetails>
                <RawDataTable title={t.common.thingRawData} row={detail.raw} />
              </AccordionDetails>
            </Accordion>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
}
