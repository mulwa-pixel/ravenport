-- Seed Initial Currencies & Countries (Kenya Launch + International Trade Corridors)
INSERT INTO currencies (code, name, symbol, exchange_rate_to_usd) VALUES
('KES', 'Kenyan Shilling', 'KSh', 129.50000000),
('USD', 'US Dollar', '$', 1.00000000),
('EUR', 'Euro', '€', 0.92000000),
('GBP', 'British Pound', '£', 0.79000000),
('UGX', 'Ugandan Shilling', 'USh', 3680.00000000),
('TZS', 'Tanzanian Shilling', 'TSh', 2620.00000000),
('AED', 'UAE Dirham', 'AED', 3.67250000)
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (code, name, region, default_currency_code) VALUES
('KE', 'Kenya', 'East Africa', 'KES'),
('UG', 'Uganda', 'East Africa', 'UGX'),
('TZ', 'Tanzania', 'East Africa', 'TZS'),
('AE', 'United Arab Emirates', 'Middle East', 'AED'),
('GB', 'United Kingdom', 'Europe', 'GBP'),
('US', 'United States', 'North America', 'USD'),
('CN', 'China', 'Asia', 'USD')
ON CONFLICT (code) DO NOTHING;

INSERT INTO roles (slug, label, category) VALUES
('buyer', 'Individual / Corporate Buyer', 'Buyers'),
('wholesaler', 'Wholesaler / Bulk Procurer', 'Buyers'),
('farmer', 'Farmer / Agricultural Producer', 'Sellers'),
('seller', 'Merchant / Manufacturer', 'Sellers'),
('digital_creator', 'Digital Entrepreneur / Developer', 'Sellers'),
('transporter', 'Transporter / Fleet Operator', 'Service providers'),
('service_provider', 'Contractor / Consultant / Technician', 'Service providers'),
('importer_exporter', 'Importer / Exporter', 'Commercial participants'),
('broker', 'Commercial Agent / Broker', 'Commercial participants'),
('investor', 'Investor / Property Owner', 'Commercial participants')
ON CONFLICT (slug) DO NOTHING;
