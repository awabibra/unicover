-- Stage 2: canonical ISO/UN country taxonomy and reversible MVP scoping.
--
-- Live catalog impact at the 2026-07-24 preflight:
--   * 392 university country codes backfilled
--   * 133 universities deactivated (84 excluded destinations, 49 without a
--     Bachelor program)
--   * 766 programs deactivated (705 Master's/PhD, 61 Bachelor programs at
--     excluded destinations)
--
-- No production row is deleted. Archived rows remain available to trusted
-- server-side maintenance through the service role.

create table public.country_taxonomy (
  iso_alpha2 text primary key
    check (iso_alpha2 ~ '^[A-Z]{2}$'),
  iso_alpha3 text not null unique
    check (iso_alpha3 ~ '^[A-Z]{3}$'),
  iso_numeric text not null unique
    check (iso_numeric ~ '^[0-9]{3}$'),
  name text not null unique,
  region_code text,
  region text,
  subregion_code text,
  subregion text,
  destination_region text
    check (
      destination_region is null
      or destination_region in ('Europe', 'Asia', 'Africa', 'Pacific')
    ),
  destination_allowed boolean not null,
  constraint country_taxonomy_destination_consistency_check check (
    (
      destination_allowed
      and destination_region is not null
      and (
        destination_region = region
        or (destination_region = 'Pacific' and region = 'Oceania')
      )
    )
    or (
      not destination_allowed
      and destination_region is null
    )
  )
);

comment on table public.country_taxonomy is
  'ISO 3166-1 codes with UN M49 region/subregion and the UniOS destination allowlist. Snapshot retrieved 2026-07-24; Taiwan is the ISO-assigned TW entry absent from the UN M49 table.';
comment on column public.country_taxonomy.destination_allowed is
  'True for UN M49 Europe, Asia, and Africa plus the explicit 14-state UniOS Pacific allowlist.';

insert into public.country_taxonomy (
  iso_alpha2,
  iso_alpha3,
  iso_numeric,
  name,
  region_code,
  region,
  subregion_code,
  subregion,
  destination_region,
  destination_allowed
)
values
('AD', 'AND', '020', 'Andorra', '150', 'Europe', '039', 'Southern Europe', 'Europe', true),
  ('AE', 'ARE', '784', 'United Arab Emirates', '142', 'Asia', '145', 'Western Asia', 'Asia', true),
  ('AF', 'AFG', '004', 'Afghanistan', '142', 'Asia', '034', 'Southern Asia', 'Asia', true),
  ('AG', 'ATG', '028', 'Antigua and Barbuda', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('AI', 'AIA', '660', 'Anguilla', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('AL', 'ALB', '008', 'Albania', '150', 'Europe', '039', 'Southern Europe', 'Europe', true),
  ('AM', 'ARM', '051', 'Armenia', '142', 'Asia', '145', 'Western Asia', 'Asia', true),
  ('AO', 'AGO', '024', 'Angola', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('AQ', 'ATA', '010', 'Antarctica', null, null, null, null, null, false),
  ('AR', 'ARG', '032', 'Argentina', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('AS', 'ASM', '016', 'American Samoa', '009', 'Oceania', '061', 'Polynesia', null, false),
  ('AT', 'AUT', '040', 'Austria', '150', 'Europe', '155', 'Western Europe', 'Europe', true),
  ('AU', 'AUS', '036', 'Australia', '009', 'Oceania', '053', 'Australia and New Zealand', 'Pacific', true),
  ('AW', 'ABW', '533', 'Aruba', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('AX', 'ALA', '248', 'Åland Islands', '150', 'Europe', '154', 'Northern Europe', 'Europe', true),
  ('AZ', 'AZE', '031', 'Azerbaijan', '142', 'Asia', '145', 'Western Asia', 'Asia', true),
  ('BA', 'BIH', '070', 'Bosnia and Herzegovina', '150', 'Europe', '039', 'Southern Europe', 'Europe', true),
  ('BB', 'BRB', '052', 'Barbados', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('BD', 'BGD', '050', 'Bangladesh', '142', 'Asia', '034', 'Southern Asia', 'Asia', true),
  ('BE', 'BEL', '056', 'Belgium', '150', 'Europe', '155', 'Western Europe', 'Europe', true),
  ('BF', 'BFA', '854', 'Burkina Faso', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('BG', 'BGR', '100', 'Bulgaria', '150', 'Europe', '151', 'Eastern Europe', 'Europe', true),
  ('BH', 'BHR', '048', 'Bahrain', '142', 'Asia', '145', 'Western Asia', 'Asia', true),
  ('BI', 'BDI', '108', 'Burundi', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('BJ', 'BEN', '204', 'Benin', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('BL', 'BLM', '652', 'Saint Barthélemy', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('BM', 'BMU', '060', 'Bermuda', '019', 'Americas', '021', 'Northern America', null, false),
  ('BN', 'BRN', '096', 'Brunei Darussalam', '142', 'Asia', '035', 'South-eastern Asia', 'Asia', true),
  ('BO', 'BOL', '068', 'Bolivia (Plurinational State of)', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('BQ', 'BES', '535', 'Bonaire, Sint Eustatius and Saba', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('BR', 'BRA', '076', 'Brazil', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('BS', 'BHS', '044', 'Bahamas', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('BT', 'BTN', '064', 'Bhutan', '142', 'Asia', '034', 'Southern Asia', 'Asia', true),
  ('BV', 'BVT', '074', 'Bouvet Island', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('BW', 'BWA', '072', 'Botswana', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('BY', 'BLR', '112', 'Belarus', '150', 'Europe', '151', 'Eastern Europe', 'Europe', true),
  ('BZ', 'BLZ', '084', 'Belize', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('CA', 'CAN', '124', 'Canada', '019', 'Americas', '021', 'Northern America', null, false),
  ('CC', 'CCK', '166', 'Cocos (Keeling) Islands', '009', 'Oceania', '053', 'Australia and New Zealand', null, false),
  ('CD', 'COD', '180', 'Democratic Republic of the Congo', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('CF', 'CAF', '140', 'Central African Republic', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('CG', 'COG', '178', 'Congo', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('CH', 'CHE', '756', 'Switzerland', '150', 'Europe', '155', 'Western Europe', 'Europe', true),
  ('CI', 'CIV', '384', 'Côte d’Ivoire', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('CK', 'COK', '184', 'Cook Islands', '009', 'Oceania', '061', 'Polynesia', null, false),
  ('CL', 'CHL', '152', 'Chile', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('CM', 'CMR', '120', 'Cameroon', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('CN', 'CHN', '156', 'China', '142', 'Asia', '030', 'Eastern Asia', 'Asia', true),
  ('CO', 'COL', '170', 'Colombia', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('CR', 'CRI', '188', 'Costa Rica', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('CU', 'CUB', '192', 'Cuba', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('CV', 'CPV', '132', 'Cabo Verde', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('CW', 'CUW', '531', 'Curaçao', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('CX', 'CXR', '162', 'Christmas Island', '009', 'Oceania', '053', 'Australia and New Zealand', null, false),
  ('CY', 'CYP', '196', 'Cyprus', '142', 'Asia', '145', 'Western Asia', 'Asia', true),
  ('CZ', 'CZE', '203', 'Czechia', '150', 'Europe', '151', 'Eastern Europe', 'Europe', true),
  ('DE', 'DEU', '276', 'Germany', '150', 'Europe', '155', 'Western Europe', 'Europe', true),
  ('DJ', 'DJI', '262', 'Djibouti', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('DK', 'DNK', '208', 'Denmark', '150', 'Europe', '154', 'Northern Europe', 'Europe', true),
  ('DM', 'DMA', '212', 'Dominica', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('DO', 'DOM', '214', 'Dominican Republic', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('DZ', 'DZA', '012', 'Algeria', '002', 'Africa', '015', 'Northern Africa', 'Africa', true),
  ('EC', 'ECU', '218', 'Ecuador', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('EE', 'EST', '233', 'Estonia', '150', 'Europe', '154', 'Northern Europe', 'Europe', true),
  ('EG', 'EGY', '818', 'Egypt', '002', 'Africa', '015', 'Northern Africa', 'Africa', true),
  ('EH', 'ESH', '732', 'Western Sahara', '002', 'Africa', '015', 'Northern Africa', 'Africa', true),
  ('ER', 'ERI', '232', 'Eritrea', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('ES', 'ESP', '724', 'Spain', '150', 'Europe', '039', 'Southern Europe', 'Europe', true),
  ('ET', 'ETH', '231', 'Ethiopia', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('FI', 'FIN', '246', 'Finland', '150', 'Europe', '154', 'Northern Europe', 'Europe', true),
  ('FJ', 'FJI', '242', 'Fiji', '009', 'Oceania', '054', 'Melanesia', 'Pacific', true),
  ('FK', 'FLK', '238', 'Falkland Islands (Malvinas)', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('FM', 'FSM', '583', 'Micronesia (Federated States of)', '009', 'Oceania', '057', 'Micronesia', 'Pacific', true),
  ('FO', 'FRO', '234', 'Faroe Islands', '150', 'Europe', '154', 'Northern Europe', 'Europe', true),
  ('FR', 'FRA', '250', 'France', '150', 'Europe', '155', 'Western Europe', 'Europe', true),
  ('GA', 'GAB', '266', 'Gabon', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('GB', 'GBR', '826', 'United Kingdom of Great Britain and Northern Ireland', '150', 'Europe', '154', 'Northern Europe', 'Europe', true),
  ('GD', 'GRD', '308', 'Grenada', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('GE', 'GEO', '268', 'Georgia', '142', 'Asia', '145', 'Western Asia', 'Asia', true),
  ('GF', 'GUF', '254', 'French Guiana', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('GG', 'GGY', '831', 'Guernsey', '150', 'Europe', '154', 'Northern Europe', 'Europe', true),
  ('GH', 'GHA', '288', 'Ghana', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('GI', 'GIB', '292', 'Gibraltar', '150', 'Europe', '039', 'Southern Europe', 'Europe', true),
  ('GL', 'GRL', '304', 'Greenland', '019', 'Americas', '021', 'Northern America', null, false),
  ('GM', 'GMB', '270', 'Gambia', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('GN', 'GIN', '324', 'Guinea', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('GP', 'GLP', '312', 'Guadeloupe', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('GQ', 'GNQ', '226', 'Equatorial Guinea', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('GR', 'GRC', '300', 'Greece', '150', 'Europe', '039', 'Southern Europe', 'Europe', true),
  ('GS', 'SGS', '239', 'South Georgia and the South Sandwich Islands', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('GT', 'GTM', '320', 'Guatemala', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('GU', 'GUM', '316', 'Guam', '009', 'Oceania', '057', 'Micronesia', null, false),
  ('GW', 'GNB', '624', 'Guinea-Bissau', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('GY', 'GUY', '328', 'Guyana', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('HK', 'HKG', '344', 'China, Hong Kong Special Administrative Region', '142', 'Asia', '030', 'Eastern Asia', 'Asia', true),
  ('HM', 'HMD', '334', 'Heard Island and McDonald Islands', '009', 'Oceania', '053', 'Australia and New Zealand', null, false),
  ('HN', 'HND', '340', 'Honduras', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('HR', 'HRV', '191', 'Croatia', '150', 'Europe', '039', 'Southern Europe', 'Europe', true),
  ('HT', 'HTI', '332', 'Haiti', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('HU', 'HUN', '348', 'Hungary', '150', 'Europe', '151', 'Eastern Europe', 'Europe', true),
  ('ID', 'IDN', '360', 'Indonesia', '142', 'Asia', '035', 'South-eastern Asia', 'Asia', true),
  ('IE', 'IRL', '372', 'Ireland', '150', 'Europe', '154', 'Northern Europe', 'Europe', true),
  ('IL', 'ISR', '376', 'Israel', '142', 'Asia', '145', 'Western Asia', 'Asia', true),
  ('IM', 'IMN', '833', 'Isle of Man', '150', 'Europe', '154', 'Northern Europe', 'Europe', true),
  ('IN', 'IND', '356', 'India', '142', 'Asia', '034', 'Southern Asia', 'Asia', true),
  ('IO', 'IOT', '086', 'British Indian Ocean Territory', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('IQ', 'IRQ', '368', 'Iraq', '142', 'Asia', '145', 'Western Asia', 'Asia', true),
  ('IR', 'IRN', '364', 'Iran (Islamic Republic of)', '142', 'Asia', '034', 'Southern Asia', 'Asia', true),
  ('IS', 'ISL', '352', 'Iceland', '150', 'Europe', '154', 'Northern Europe', 'Europe', true),
  ('IT', 'ITA', '380', 'Italy', '150', 'Europe', '039', 'Southern Europe', 'Europe', true),
  ('JE', 'JEY', '832', 'Jersey', '150', 'Europe', '154', 'Northern Europe', 'Europe', true),
  ('JM', 'JAM', '388', 'Jamaica', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('JO', 'JOR', '400', 'Jordan', '142', 'Asia', '145', 'Western Asia', 'Asia', true),
  ('JP', 'JPN', '392', 'Japan', '142', 'Asia', '030', 'Eastern Asia', 'Asia', true),
  ('KE', 'KEN', '404', 'Kenya', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('KG', 'KGZ', '417', 'Kyrgyzstan', '142', 'Asia', '143', 'Central Asia', 'Asia', true),
  ('KH', 'KHM', '116', 'Cambodia', '142', 'Asia', '035', 'South-eastern Asia', 'Asia', true),
  ('KI', 'KIR', '296', 'Kiribati', '009', 'Oceania', '057', 'Micronesia', 'Pacific', true),
  ('KM', 'COM', '174', 'Comoros', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('KN', 'KNA', '659', 'Saint Kitts and Nevis', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('KP', 'PRK', '408', 'Democratic People''s Republic of Korea', '142', 'Asia', '030', 'Eastern Asia', 'Asia', true),
  ('KR', 'KOR', '410', 'Republic of Korea', '142', 'Asia', '030', 'Eastern Asia', 'Asia', true),
  ('KW', 'KWT', '414', 'Kuwait', '142', 'Asia', '145', 'Western Asia', 'Asia', true),
  ('KY', 'CYM', '136', 'Cayman Islands', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('KZ', 'KAZ', '398', 'Kazakhstan', '142', 'Asia', '143', 'Central Asia', 'Asia', true),
  ('LA', 'LAO', '418', 'Lao People''s Democratic Republic', '142', 'Asia', '035', 'South-eastern Asia', 'Asia', true),
  ('LB', 'LBN', '422', 'Lebanon', '142', 'Asia', '145', 'Western Asia', 'Asia', true),
  ('LC', 'LCA', '662', 'Saint Lucia', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('LI', 'LIE', '438', 'Liechtenstein', '150', 'Europe', '155', 'Western Europe', 'Europe', true),
  ('LK', 'LKA', '144', 'Sri Lanka', '142', 'Asia', '034', 'Southern Asia', 'Asia', true),
  ('LR', 'LBR', '430', 'Liberia', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('LS', 'LSO', '426', 'Lesotho', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('LT', 'LTU', '440', 'Lithuania', '150', 'Europe', '154', 'Northern Europe', 'Europe', true),
  ('LU', 'LUX', '442', 'Luxembourg', '150', 'Europe', '155', 'Western Europe', 'Europe', true),
  ('LV', 'LVA', '428', 'Latvia', '150', 'Europe', '154', 'Northern Europe', 'Europe', true),
  ('LY', 'LBY', '434', 'Libya', '002', 'Africa', '015', 'Northern Africa', 'Africa', true),
  ('MA', 'MAR', '504', 'Morocco', '002', 'Africa', '015', 'Northern Africa', 'Africa', true),
  ('MC', 'MCO', '492', 'Monaco', '150', 'Europe', '155', 'Western Europe', 'Europe', true),
  ('MD', 'MDA', '498', 'Republic of Moldova', '150', 'Europe', '151', 'Eastern Europe', 'Europe', true),
  ('ME', 'MNE', '499', 'Montenegro', '150', 'Europe', '039', 'Southern Europe', 'Europe', true),
  ('MF', 'MAF', '663', 'Saint Martin (French Part)', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('MG', 'MDG', '450', 'Madagascar', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('MH', 'MHL', '584', 'Marshall Islands', '009', 'Oceania', '057', 'Micronesia', 'Pacific', true),
  ('MK', 'MKD', '807', 'North Macedonia', '150', 'Europe', '039', 'Southern Europe', 'Europe', true),
  ('ML', 'MLI', '466', 'Mali', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('MM', 'MMR', '104', 'Myanmar', '142', 'Asia', '035', 'South-eastern Asia', 'Asia', true),
  ('MN', 'MNG', '496', 'Mongolia', '142', 'Asia', '030', 'Eastern Asia', 'Asia', true),
  ('MO', 'MAC', '446', 'China, Macao Special Administrative Region', '142', 'Asia', '030', 'Eastern Asia', 'Asia', true),
  ('MP', 'MNP', '580', 'Northern Mariana Islands', '009', 'Oceania', '057', 'Micronesia', null, false),
  ('MQ', 'MTQ', '474', 'Martinique', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('MR', 'MRT', '478', 'Mauritania', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('MS', 'MSR', '500', 'Montserrat', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('MT', 'MLT', '470', 'Malta', '150', 'Europe', '039', 'Southern Europe', 'Europe', true),
  ('MU', 'MUS', '480', 'Mauritius', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('MV', 'MDV', '462', 'Maldives', '142', 'Asia', '034', 'Southern Asia', 'Asia', true),
  ('MW', 'MWI', '454', 'Malawi', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('MX', 'MEX', '484', 'Mexico', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('MY', 'MYS', '458', 'Malaysia', '142', 'Asia', '035', 'South-eastern Asia', 'Asia', true),
  ('MZ', 'MOZ', '508', 'Mozambique', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('NA', 'NAM', '516', 'Namibia', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('NC', 'NCL', '540', 'New Caledonia', '009', 'Oceania', '054', 'Melanesia', null, false),
  ('NE', 'NER', '562', 'Niger', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('NF', 'NFK', '574', 'Norfolk Island', '009', 'Oceania', '053', 'Australia and New Zealand', null, false),
  ('NG', 'NGA', '566', 'Nigeria', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('NI', 'NIC', '558', 'Nicaragua', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('NL', 'NLD', '528', 'Netherlands (Kingdom of the)', '150', 'Europe', '155', 'Western Europe', 'Europe', true),
  ('NO', 'NOR', '578', 'Norway', '150', 'Europe', '154', 'Northern Europe', 'Europe', true),
  ('NP', 'NPL', '524', 'Nepal', '142', 'Asia', '034', 'Southern Asia', 'Asia', true),
  ('NR', 'NRU', '520', 'Nauru', '009', 'Oceania', '057', 'Micronesia', 'Pacific', true),
  ('NU', 'NIU', '570', 'Niue', '009', 'Oceania', '061', 'Polynesia', null, false),
  ('NZ', 'NZL', '554', 'New Zealand', '009', 'Oceania', '053', 'Australia and New Zealand', 'Pacific', true),
  ('OM', 'OMN', '512', 'Oman', '142', 'Asia', '145', 'Western Asia', 'Asia', true),
  ('PA', 'PAN', '591', 'Panama', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('PE', 'PER', '604', 'Peru', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('PF', 'PYF', '258', 'French Polynesia', '009', 'Oceania', '061', 'Polynesia', null, false),
  ('PG', 'PNG', '598', 'Papua New Guinea', '009', 'Oceania', '054', 'Melanesia', 'Pacific', true),
  ('PH', 'PHL', '608', 'Philippines', '142', 'Asia', '035', 'South-eastern Asia', 'Asia', true),
  ('PK', 'PAK', '586', 'Pakistan', '142', 'Asia', '034', 'Southern Asia', 'Asia', true),
  ('PL', 'POL', '616', 'Poland', '150', 'Europe', '151', 'Eastern Europe', 'Europe', true),
  ('PM', 'SPM', '666', 'Saint Pierre and Miquelon', '019', 'Americas', '021', 'Northern America', null, false),
  ('PN', 'PCN', '612', 'Pitcairn', '009', 'Oceania', '061', 'Polynesia', null, false),
  ('PR', 'PRI', '630', 'Puerto Rico', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('PS', 'PSE', '275', 'State of Palestine', '142', 'Asia', '145', 'Western Asia', 'Asia', true),
  ('PT', 'PRT', '620', 'Portugal', '150', 'Europe', '039', 'Southern Europe', 'Europe', true),
  ('PW', 'PLW', '585', 'Palau', '009', 'Oceania', '057', 'Micronesia', 'Pacific', true),
  ('PY', 'PRY', '600', 'Paraguay', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('QA', 'QAT', '634', 'Qatar', '142', 'Asia', '145', 'Western Asia', 'Asia', true),
  ('RE', 'REU', '638', 'Réunion', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('RO', 'ROU', '642', 'Romania', '150', 'Europe', '151', 'Eastern Europe', 'Europe', true),
  ('RS', 'SRB', '688', 'Serbia', '150', 'Europe', '039', 'Southern Europe', 'Europe', true),
  ('RU', 'RUS', '643', 'Russian Federation', '150', 'Europe', '151', 'Eastern Europe', 'Europe', true),
  ('RW', 'RWA', '646', 'Rwanda', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('SA', 'SAU', '682', 'Saudi Arabia', '142', 'Asia', '145', 'Western Asia', 'Asia', true),
  ('SB', 'SLB', '090', 'Solomon Islands', '009', 'Oceania', '054', 'Melanesia', 'Pacific', true),
  ('SC', 'SYC', '690', 'Seychelles', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('SD', 'SDN', '729', 'Sudan', '002', 'Africa', '015', 'Northern Africa', 'Africa', true),
  ('SE', 'SWE', '752', 'Sweden', '150', 'Europe', '154', 'Northern Europe', 'Europe', true),
  ('SG', 'SGP', '702', 'Singapore', '142', 'Asia', '035', 'South-eastern Asia', 'Asia', true),
  ('SH', 'SHN', '654', 'Saint Helena', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('SI', 'SVN', '705', 'Slovenia', '150', 'Europe', '039', 'Southern Europe', 'Europe', true),
  ('SJ', 'SJM', '744', 'Svalbard and Jan Mayen Islands', '150', 'Europe', '154', 'Northern Europe', 'Europe', true),
  ('SK', 'SVK', '703', 'Slovakia', '150', 'Europe', '151', 'Eastern Europe', 'Europe', true),
  ('SL', 'SLE', '694', 'Sierra Leone', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('SM', 'SMR', '674', 'San Marino', '150', 'Europe', '039', 'Southern Europe', 'Europe', true),
  ('SN', 'SEN', '686', 'Senegal', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('SO', 'SOM', '706', 'Somalia', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('SR', 'SUR', '740', 'Suriname', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('SS', 'SSD', '728', 'South Sudan', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('ST', 'STP', '678', 'Sao Tome and Principe', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('SV', 'SLV', '222', 'El Salvador', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('SX', 'SXM', '534', 'Sint Maarten (Dutch part)', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('SY', 'SYR', '760', 'Syrian Arab Republic', '142', 'Asia', '145', 'Western Asia', 'Asia', true),
  ('SZ', 'SWZ', '748', 'Eswatini', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('TC', 'TCA', '796', 'Turks and Caicos Islands', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('TD', 'TCD', '148', 'Chad', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('TF', 'ATF', '260', 'French Southern Territories', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('TG', 'TGO', '768', 'Togo', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('TH', 'THA', '764', 'Thailand', '142', 'Asia', '035', 'South-eastern Asia', 'Asia', true),
  ('TJ', 'TJK', '762', 'Tajikistan', '142', 'Asia', '143', 'Central Asia', 'Asia', true),
  ('TK', 'TKL', '772', 'Tokelau', '009', 'Oceania', '061', 'Polynesia', null, false),
  ('TL', 'TLS', '626', 'Timor-Leste', '142', 'Asia', '035', 'South-eastern Asia', 'Asia', true),
  ('TM', 'TKM', '795', 'Turkmenistan', '142', 'Asia', '143', 'Central Asia', 'Asia', true),
  ('TN', 'TUN', '788', 'Tunisia', '002', 'Africa', '015', 'Northern Africa', 'Africa', true),
  ('TO', 'TON', '776', 'Tonga', '009', 'Oceania', '061', 'Polynesia', 'Pacific', true),
  ('TR', 'TUR', '792', 'Türkiye', '142', 'Asia', '145', 'Western Asia', 'Asia', true),
  ('TT', 'TTO', '780', 'Trinidad and Tobago', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('TV', 'TUV', '798', 'Tuvalu', '009', 'Oceania', '061', 'Polynesia', 'Pacific', true),
  ('TW', 'TWN', '158', 'Taiwan', '142', 'Asia', '030', 'Eastern Asia', 'Asia', true),
  ('TZ', 'TZA', '834', 'United Republic of Tanzania', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('UA', 'UKR', '804', 'Ukraine', '150', 'Europe', '151', 'Eastern Europe', 'Europe', true),
  ('UG', 'UGA', '800', 'Uganda', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('UM', 'UMI', '581', 'United States Minor Outlying Islands', '009', 'Oceania', '057', 'Micronesia', null, false),
  ('US', 'USA', '840', 'United States of America', '019', 'Americas', '021', 'Northern America', null, false),
  ('UY', 'URY', '858', 'Uruguay', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('UZ', 'UZB', '860', 'Uzbekistan', '142', 'Asia', '143', 'Central Asia', 'Asia', true),
  ('VA', 'VAT', '336', 'Holy See', '150', 'Europe', '039', 'Southern Europe', 'Europe', true),
  ('VC', 'VCT', '670', 'Saint Vincent and the Grenadines', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('VE', 'VEN', '862', 'Venezuela (Bolivarian Republic of)', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('VG', 'VGB', '092', 'British Virgin Islands', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('VI', 'VIR', '850', 'United States Virgin Islands', '019', 'Americas', '419', 'Latin America and the Caribbean', null, false),
  ('VN', 'VNM', '704', 'Viet Nam', '142', 'Asia', '035', 'South-eastern Asia', 'Asia', true),
  ('VU', 'VUT', '548', 'Vanuatu', '009', 'Oceania', '054', 'Melanesia', 'Pacific', true),
  ('WF', 'WLF', '876', 'Wallis and Futuna Islands', '009', 'Oceania', '061', 'Polynesia', null, false),
  ('WS', 'WSM', '882', 'Samoa', '009', 'Oceania', '061', 'Polynesia', 'Pacific', true),
  ('YE', 'YEM', '887', 'Yemen', '142', 'Asia', '145', 'Western Asia', 'Asia', true),
  ('YT', 'MYT', '175', 'Mayotte', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('ZA', 'ZAF', '710', 'South Africa', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('ZM', 'ZMB', '894', 'Zambia', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true),
  ('ZW', 'ZWE', '716', 'Zimbabwe', '002', 'Africa', '202', 'Sub-Saharan Africa', 'Africa', true)
;

-- Resolve legacy catalog and applicant names once during migration. Runtime
-- product code uses ISO alpha-2 identifiers and never consults this alias set.
create temporary table stage2_country_aliases (
  alias text primary key,
  iso_alpha2 text not null
) on commit drop;

insert into stage2_country_aliases (alias, iso_alpha2)
select lower(btrim(name)), iso_alpha2
from public.country_taxonomy;

insert into stage2_country_aliases (alias, iso_alpha2)
values
  ('bolivia', 'BO'),
  ('brunei', 'BN'),
  ('cape verde', 'CV'),
  ('congo (congo-brazzaville)', 'CG'),
  ('cote d''ivoire', 'CI'),
  ('czech republic', 'CZ'),
  ('czechia (czech republic)', 'CZ'),
  ('democratic republic of the congo', 'CD'),
  ('eswatini (fmr. ''swaziland'')', 'SZ'),
  ('federated states of micronesia', 'FM'),
  ('hong kong', 'HK'),
  ('iran', 'IR'),
  ('laos', 'LA'),
  ('macao', 'MO'),
  ('macau', 'MO'),
  ('micronesia', 'FM'),
  ('moldova', 'MD'),
  ('myanmar (formerly burma)', 'MM'),
  ('netherlands', 'NL'),
  ('north korea', 'KP'),
  ('palestine state', 'PS'),
  ('republic of the congo', 'CG'),
  ('russia', 'RU'),
  ('south korea', 'KR'),
  ('syria', 'SY'),
  ('tanzania', 'TZ'),
  ('turkey', 'TR'),
  ('uae', 'AE'),
  ('uk', 'GB'),
  ('united kingdom', 'GB'),
  ('united states', 'US'),
  ('venezuela', 'VE'),
  ('vietnam', 'VN')
on conflict (alias) do update
set iso_alpha2 = excluded.iso_alpha2;

-- Stage 1 rejected out-of-scope new rows while preserving legacy rows. Stage 2
-- replaces those free-text checks with canonical identifiers and lifecycle
-- state, so the old checks must be removed before the archival update.
alter table public.universities
  drop constraint if exists universities_supported_destination_check;
alter table public.programs
  drop constraint if exists programs_degree_level_bachelors_check;

alter table public.universities
  add column country_code text,
  add column is_active boolean not null default true,
  add column archived_at timestamptz,
  add column archive_reasons text[] not null default '{}'::text[];

update public.universities as university
set country_code = alias.iso_alpha2
from stage2_country_aliases as alias
where lower(btrim(university.country)) = alias.alias;

do $$
declare
  unmapped_countries text;
begin
  select string_agg(distinct country, ', ' order by country)
  into unmapped_countries
  from public.universities
  where country_code is null;

  if unmapped_countries is not null then
    raise exception
      'Stage 2 cannot safely map university countries: %',
      unmapped_countries;
  end if;
end;
$$;

alter table public.universities
  alter column country_code set not null,
  add constraint universities_country_code_fkey
    foreign key (country_code)
    references public.country_taxonomy(iso_alpha2);

alter table public.programs
  add column is_active boolean not null default true,
  add column archived_at timestamptz,
  add column archive_reasons text[] not null default '{}'::text[];

-- Store all applicant geography as ISO codes. The legacy text fields remain
-- temporarily for rollback compatibility but receive no production writes.
-- These canonical fields remain globally selectable; destination_allowed is
-- intentionally not part of their FKs.
alter table public.user_profiles
  add column citizenship_country_code text,
  add column residency_country_code text,
  add column diploma_country_code text;

update public.user_profiles as profile
set citizenship_country_code = coalesce(
  (
    select alias.iso_alpha2
    from stage2_country_aliases as alias
    where alias.alias = lower(btrim(profile.citizenship))
  ),
  case
    when exists (
      select 1
      from public.country_taxonomy
      where iso_alpha2 = upper(btrim(profile.citizenship))
    )
    then upper(btrim(profile.citizenship))
  end
)
where citizenship is not null;

update public.user_profiles as profile
set residency_country_code = coalesce(
  (
    select alias.iso_alpha2
    from stage2_country_aliases as alias
    where alias.alias = lower(btrim(profile.residency))
  ),
  case
    when exists (
      select 1
      from public.country_taxonomy
      where iso_alpha2 = upper(btrim(profile.residency))
    )
    then upper(btrim(profile.residency))
  end
)
where residency is not null;

do $$
begin
  if exists (
    select 1
    from public.user_profiles
    where citizenship is not null
      and citizenship_country_code is null
  ) then
    raise exception
      'Stage 2 found an applicant citizenship that cannot be mapped to ISO alpha-2';
  end if;

  if exists (
    select 1
    from public.user_profiles
    where residency is not null
      and residency_country_code is null
  ) then
    raise exception
      'Stage 2 found an applicant residency that cannot be mapped to ISO alpha-2';
  end if;
end;
$$;

alter table public.user_profiles
  add constraint user_profiles_citizenship_country_code_fkey
    foreign key (citizenship_country_code)
    references public.country_taxonomy(iso_alpha2),
  add constraint user_profiles_residency_country_code_fkey
    foreign key (residency_country_code)
    references public.country_taxonomy(iso_alpha2),
  add constraint user_profiles_diploma_country_code_fkey
    foreign key (diploma_country_code)
    references public.country_taxonomy(iso_alpha2),
  add constraint user_profiles_target_regions_check
    check (
      target_regions is null
      or target_regions <@ array['Europe', 'Asia', 'Africa', 'Pacific']::text[]
    );

-- Archive existing out-of-contract universities. This is reversible metadata
-- only: no catalog row is deleted and the legacy country label is preserved.
update public.universities as university
set
  is_active = (
    taxonomy.destination_allowed
    and exists (
      select 1
      from public.programs
      where programs.university_id = university.id
        and programs.degree_level = 'Bachelor''s'
    )
  ),
  archived_at = case
    when taxonomy.destination_allowed
      and exists (
        select 1
        from public.programs
        where programs.university_id = university.id
          and programs.degree_level = 'Bachelor''s'
      )
    then null
    else coalesce(university.archived_at, statement_timestamp())
  end,
  archive_reasons = array_remove(
    array[
      case
        when not taxonomy.destination_allowed
        then 'excluded_destination'::text
      end,
      case
        when not exists (
          select 1
          from public.programs
          where programs.university_id = university.id
            and programs.degree_level = 'Bachelor''s'
        )
        then 'no_bachelor_program'::text
      end
    ],
    null
  )
from public.country_taxonomy as taxonomy
where taxonomy.iso_alpha2 = university.country_code;

-- Archive every non-Bachelor program and every program whose destination
-- university is outside the MVP. Parent-unavailable is retained as a distinct
-- operational reason for allowed-region universities with no Bachelor program.
update public.programs as program
set
  is_active = (
    program.degree_level = 'Bachelor''s'
    and university.is_active
  ),
  archived_at = case
    when program.degree_level = 'Bachelor''s'
      and university.is_active
    then null
    else coalesce(program.archived_at, statement_timestamp())
  end,
  archive_reasons = array_remove(
    array[
      case
        when program.degree_level <> 'Bachelor''s'
        then 'unsupported_degree'::text
      end,
      case
        when not taxonomy.destination_allowed
        then 'excluded_destination'::text
      end,
      case
        when taxonomy.destination_allowed
          and not university.is_active
        then 'parent_unavailable'::text
      end
    ],
    null
  )
from public.universities as university
join public.country_taxonomy as taxonomy
  on taxonomy.iso_alpha2 = university.country_code
where university.id = program.university_id;

alter table public.universities
  add constraint universities_archive_state_check check (
    (
      is_active
      and archived_at is null
      and cardinality(archive_reasons) = 0
    )
    or (
      not is_active
      and archived_at is not null
      and cardinality(archive_reasons) > 0
    )
  );

alter table public.programs
  add constraint programs_archive_state_check check (
    (
      is_active
      and archived_at is null
      and cardinality(archive_reasons) = 0
    )
    or (
      not is_active
      and archived_at is not null
      and cardinality(archive_reasons) > 0
    )
  ),
  add constraint programs_active_bachelors_check check (
    not is_active
    or degree_level = 'Bachelor''s'
  );

-- New and reactivated catalog rows must obey the canonical destination scope.
-- The university's Bachelor existence is enforced by read policies so a trusted
-- importer can create the parent before its programs without an unsafe window.
create or replace function private.enforce_university_destination_scope()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  country_record public.country_taxonomy%rowtype;
begin
  select *
  into country_record
  from public.country_taxonomy
  where iso_alpha2 = new.country_code;

  if not found then
    raise exception 'Unknown ISO alpha-2 country code: %', new.country_code;
  end if;

  if new.is_active and not country_record.destination_allowed then
    raise exception
      'Country % is not an allowed UniOS destination',
      new.country_code;
  end if;

  new.country := country_record.name;
  return new;
end;
$$;

create or replace function private.enforce_program_scope()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.is_active and new.degree_level <> 'Bachelor''s' then
    raise exception 'Only Bachelor programs may be active';
  end if;

  if new.is_active and not exists (
    select 1
    from public.universities
    join public.country_taxonomy
      on country_taxonomy.iso_alpha2 = universities.country_code
    where universities.id = new.university_id
      and universities.is_active
      and country_taxonomy.destination_allowed
  ) then
    raise exception
      'An active program requires an active university in an allowed destination';
  end if;

  return new;
end;
$$;

revoke all on function private.enforce_university_destination_scope()
  from public, anon, authenticated, service_role;
revoke all on function private.enforce_program_scope()
  from public, anon, authenticated, service_role;

create trigger enforce_university_destination_scope
before insert or update of country_code, is_active
on public.universities
for each row
execute function private.enforce_university_destination_scope();

create trigger enforce_program_scope
before insert or update of university_id, degree_level, is_active
on public.programs
for each row
execute function private.enforce_program_scope();

-- Narrow, fixed-search-path predicates let RLS inspect the catalog without
-- recursive university/program policy evaluation. They expose only booleans.
create or replace function private.is_active_destination_university(
  university_uuid uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.universities
    join public.country_taxonomy
      on country_taxonomy.iso_alpha2 = universities.country_code
    where universities.id = university_uuid
      and universities.is_active
      and country_taxonomy.destination_allowed
      and exists (
        select 1
        from public.programs
        where programs.university_id = universities.id
          and programs.is_active
          and programs.degree_level = 'Bachelor''s'
      )
  );
$$;

create or replace function private.is_active_bachelor_program(
  program_uuid uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.programs
    where programs.id = program_uuid
      and programs.is_active
      and programs.degree_level = 'Bachelor''s'
      and private.is_active_destination_university(programs.university_id)
  );
$$;

revoke all on function private.is_active_destination_university(uuid)
  from public, anon, authenticated, service_role;
revoke all on function private.is_active_bachelor_program(uuid)
  from public, anon, authenticated, service_role;
grant execute on function private.is_active_destination_university(uuid)
  to anon, authenticated, service_role;
grant execute on function private.is_active_bachelor_program(uuid)
  to anon, authenticated, service_role;

create index universities_country_code_idx
  on public.universities (country_code);
create index universities_active_country_code_idx
  on public.universities (country_code)
  where is_active;
create index programs_active_bachelor_university_id_idx
  on public.programs (university_id)
  where is_active and degree_level = 'Bachelor''s';
create index user_profiles_citizenship_country_code_idx
  on public.user_profiles (citizenship_country_code)
  where citizenship_country_code is not null;
create index user_profiles_residency_country_code_idx
  on public.user_profiles (residency_country_code)
  where residency_country_code is not null;
create index user_profiles_diploma_country_code_idx
  on public.user_profiles (diploma_country_code)
  where diploma_country_code is not null;

alter table public.country_taxonomy enable row level security;

do $$
declare
  policy_record record;
begin
  for policy_record in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = any (
        array[
          'country_taxonomy',
          'universities',
          'programs',
          'scholarships',
          'university_profiles',
          'university_sources',
          'program_intelligence',
          'user_profiles',
          'user_pipelines'
        ]
      )
  loop
    execute format(
      'drop policy %I on %I.%I',
      policy_record.policyname,
      policy_record.schemaname,
      policy_record.tablename
    );
  end loop;
end;
$$;

create policy country_taxonomy_read
on public.country_taxonomy
for select
to anon, authenticated
using (true);

create policy catalog_read_universities
on public.universities
for select
to anon, authenticated
using (private.is_active_destination_university(id));

create policy catalog_read_programs
on public.programs
for select
to anon, authenticated
using (
  is_active
  and degree_level = 'Bachelor''s'
  and private.is_active_destination_university(university_id)
);

create policy catalog_read_scholarships
on public.scholarships
for select
to anon, authenticated
using (
  private.is_active_destination_university(university_id)
  and (
    program_id is null
    or private.is_active_bachelor_program(program_id)
  )
);

create policy catalog_read_university_profiles
on public.university_profiles
for select
to anon, authenticated
using (
  private.is_active_destination_university(university_id)
);

create policy catalog_read_university_sources
on public.university_sources
for select
to anon, authenticated
using (
  private.is_active_destination_university(university_id)
);

create policy catalog_read_program_intelligence
on public.program_intelligence
for select
to anon, authenticated
using (
  private.is_active_bachelor_program(program_id)
);

create policy user_profiles_select_own
on public.user_profiles
for select
to authenticated
using (id = (select auth.jwt() ->> 'sub'));

create policy user_profiles_insert_own
on public.user_profiles
for insert
to authenticated
with check (id = (select auth.jwt() ->> 'sub'));

create policy user_profiles_update_own
on public.user_profiles
for update
to authenticated
using (id = (select auth.jwt() ->> 'sub'))
with check (id = (select auth.jwt() ->> 'sub'));

create policy user_pipelines_select_own
on public.user_pipelines
for select
to authenticated
using (
  user_id = (select auth.jwt() ->> 'sub')
  and private.is_active_destination_university(university_id)
);

create policy user_pipelines_insert_own
on public.user_pipelines
for insert
to authenticated
with check (
  user_id = (select auth.jwt() ->> 'sub')
  and private.is_active_destination_university(university_id)
);

create policy user_pipelines_delete_own
on public.user_pipelines
for delete
to authenticated
using (user_id = (select auth.jwt() ->> 'sub'));

revoke all on table public.country_taxonomy
  from public, anon, authenticated, service_role;
grant select on table public.country_taxonomy
  to anon, authenticated;
grant select, insert, update, delete on table public.country_taxonomy
  to service_role;

-- No runtime policy or constraint uses the Stage 1 free-text classifier.
drop function private.is_supported_destination_country(text);

comment on column public.universities.country is
  'Legacy display field. Runtime filtering and joins must use country_code.';
comment on column public.universities.country_code is
  'Canonical ISO 3166-1 alpha-2 identifier.';
comment on column public.universities.is_active is
  'False when the university is outside the MVP destination scope or has no active Bachelor program.';
comment on column public.programs.is_active is
  'True only for Bachelor programs at active, allowed-destination universities.';
comment on column public.user_profiles.diploma_country_code is
  'Global ISO 3166-1 alpha-2 diploma-origin identifier; not limited by destination scope.';
comment on column public.user_profiles.citizenship is
  'Legacy compatibility field. Production application writes citizenship_country_code.';
comment on column public.user_profiles.residency is
  'Legacy compatibility field. Production application writes residency_country_code.';
