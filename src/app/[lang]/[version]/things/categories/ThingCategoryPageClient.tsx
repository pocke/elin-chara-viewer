'use client';
import {
  Box,
  Breadcrumbs,
  Button,
  Chip,
  Container,
  Link as MuiLink,
  Typography,
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  Category as CategoryIcon,
} from '@mui/icons-material';
import { Suspense } from 'react';
import { NoPrefetchLink as Link } from '@/components/NoPrefetchLink';
import { GameVersion } from '@/lib/db';
import { useTranslation } from '@/lib/simple-i18n';
import { thingCategoryPath } from '@/lib/thingCategories';
import { ThingCategoryPageData } from '@/lib/thingPage';
import DataGridThingTable from '../DataGridThingTable';

interface ThingCategoryPageClientProps {
  data: ThingCategoryPageData;
  version: GameVersion;
}

export default function ThingCategoryPageClient({
  data,
  version,
}: ThingCategoryPageClientProps) {
  const { t, language } = useTranslation();

  return (
    <Container maxWidth="xl">
      <Box sx={{ my: 4 }}>
        <Button
          component={Link}
          href={`/${language}/${version}/things`}
          startIcon={<ArrowBackIcon />}
          sx={{ mb: 3 }}
          variant="outlined"
        >
          {t.common.backToThings}
        </Button>

        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
          <CategoryIcon sx={{ mr: 2, fontSize: 40 }} />
          <Typography variant="h3" component="h1">
            {data.name}
          </Typography>
        </Box>

        <Breadcrumbs aria-label="breadcrumb" sx={{ mb: 3 }}>
          <MuiLink
            component={Link}
            href={`/${language}/${version}/things`}
            underline="hover"
          >
            {t.common.things}
          </MuiLink>
          {data.ancestors.map((ancestor) => (
            <MuiLink
              key={ancestor.id}
              component={Link}
              href={thingCategoryPath(language, version, ancestor.id)}
              underline="hover"
            >
              {ancestor.name}
            </MuiLink>
          ))}
        </Breadcrumbs>

        {data.children.length > 0 && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="h6" component="h2" gutterBottom>
              {t.thing.subcategories}
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {data.children.map((child) => (
                <Chip
                  key={child.id}
                  component={Link}
                  href={thingCategoryPath(language, version, child.id)}
                  clickable
                  variant="outlined"
                  label={`${child.name} (${child.count.toLocaleString(language)})`}
                />
              ))}
            </Box>
          </Box>
        )}

        <Suspense fallback={<div>{t.common.loading}...</div>}>
          <DataGridThingTable
            data={data.list}
            version={version}
            basePath={thingCategoryPath(language, version, data.id)}
          />
        </Suspense>
      </Box>
    </Container>
  );
}
