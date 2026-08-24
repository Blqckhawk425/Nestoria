'use client';

/**
 * Codenza Real Estate - Property Listings & Architectural AI Descriptions
 */

import React, { useState, useEffect } from 'react';
import {
  Building2,
  Plus,
  Search,
  Sparkles,
  MapPin,
  Bed,
  Bath,
  Maximize2,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAiAssistant } from '@/context/AiAssistantContext';
import { useToast } from '@/context/ToastContext';
import { api } from '@/lib/api/client';
import { Property, PropertyType } from '@/types/realestate';
import { formatCurrency } from '@/lib/formatters';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Input';

export default function PropertiesPage() {
  const { activeOrganization } = useAuth();
  const { openDrawer } = useAiAssistant();
  const toast = useToast();
  const [properties, setProperties] = useState<Property[]>([]);
  const [search, setSearch] = useState('');
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [title, setTitle] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Lagos');
  const [price, setPrice] = useState('450000000');
  const [type, setType] = useState<PropertyType>('residential');
  const [bedrooms, setBedrooms] = useState('4');
  const [bathrooms, setBathrooms] = useState('4');
  const [areaSqFt, setAreaSqFt] = useState('4200');
  const [description, setDescription] = useState('');

  const fetchProperties = async () => {
    try {
      const data = await api.get<Property[]>('/real-estate/properties');
      setProperties(data || []);
      if (data && data.length > 0 && !selectedProperty) {
        setSelectedProperty(data[0]);
      }
    } catch {
      // Fallback
    }
  };

  useEffect(() => {
    if (activeOrganization) {
      fetchProperties();
    }
  }, [activeOrganization]);

  const currency = activeOrganization?.settings.defaultCurrency || 'NGN';

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !address.trim()) return;

    setIsSubmitting(true);
    try {
      const created = await api.post<Property>('/real-estate/properties', {
        title: title.trim(),
        price: parseFloat(price) || 200000000,
        type,
        location: {
          address,
          city,
          state: 'Lagos',
          country: 'Nigeria',
        },
        features: {
          bedrooms: parseInt(bedrooms) || 3,
          bathrooms: parseInt(bathrooms) || 3,
          areaSqFt: parseInt(areaSqFt) || 3000,
          solarPower: true,
        },
        description,
        currency,
      });

      setProperties((prev) => [created, ...prev]);
      setSelectedProperty(created);
      setIsAddModalOpen(false);
      setTitle('');
      setAddress('');
      setDescription('');
      toast.success('Listing Published', `Added "${created.title}" to property portfolio.`);
    } catch (err: any) {
      toast.error('Failed to create listing', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filtered = properties.filter(
    (p) =>
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.location.address.toLowerCase().includes(search.toLowerCase()) ||
      p.location.city.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-brand-charcoal-900 dark:text-white">
            Exclusive Property Listings
          </h1>
          <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
            Luxury residential, commercial towers, and smart development projects with AI copy generation.
          </p>
        </div>

        <Button
          variant="primary"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => setIsAddModalOpen(true)}
        >
          Add New Property
        </Button>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3 top-3 text-brand-charcoal-400" />
        <input
          type="text"
          placeholder="Filter properties by title or location..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full h-10 pl-9 pr-4 text-xs bg-white dark:bg-brand-charcoal-900 border border-brand-charcoal-200 dark:border-brand-charcoal-800 rounded-xl text-brand-charcoal-900 dark:text-white placeholder:text-brand-charcoal-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
        />
      </div>

      {/* Listings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((prop) => (
          <Card key={prop.id} hoverEffect className="overflow-hidden flex flex-col justify-between">
            <div>
              <div className="h-48 w-full relative bg-brand-charcoal-800 overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={prop.images[0]}
                  alt={prop.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 left-3">
                  <Badge variant={prop.status === 'available' ? 'emerald' : 'amber'} size="sm">
                    {prop.status.replace('_', ' ').toUpperCase()}
                  </Badge>
                </div>
                <div className="absolute bottom-3 right-3 px-3 py-1 rounded-xl bg-brand-charcoal-950/80 backdrop-blur-md text-white font-heading font-extrabold text-sm shadow-md">
                  {formatCurrency(prop.price, prop.currency)}
                </div>
              </div>

              <div className="p-5 space-y-3">
                <h3 className="font-heading font-bold text-base text-brand-charcoal-900 dark:text-white line-clamp-1">
                  {prop.title}
                </h3>
                <div className="flex items-center gap-1.5 text-xs text-brand-charcoal-500">
                  <MapPin className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                  <span className="truncate">{prop.location.address}, {prop.location.city}</span>
                </div>

                <p className="text-xs text-brand-charcoal-600 dark:text-brand-charcoal-300 line-clamp-2">
                  {prop.aiDescription || prop.description}
                </p>

                <div className="flex items-center gap-4 text-xs text-brand-charcoal-600 dark:text-brand-charcoal-400 pt-2 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800">
                  {prop.features.bedrooms && (
                    <span className="flex items-center gap-1">
                      <Bed className="w-3.5 h-3.5" />
                      {prop.features.bedrooms} Beds
                    </span>
                  )}
                  {prop.features.bathrooms && (
                    <span className="flex items-center gap-1">
                      <Bath className="w-3.5 h-3.5" />
                      {prop.features.bathrooms} Baths
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <Maximize2 className="w-3.5 h-3.5" />
                    {prop.features.areaSqFt} sq ft
                  </span>
                </div>
              </div>
            </div>

            <div className="p-5 pt-0 flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() =>
                  openDrawer(
                    'real-estate',
                    'property_description',
                    `Generate an architectural brochure description for ${prop.title} in ${prop.location.city}.`
                  )
                }
                leftIcon={<Sparkles className="w-3.5 h-3.5 text-amber-500" />}
              >
                AI Copywriter
              </Button>
              {prop.virtualTourUrl && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => toast.info('Virtual Tour', `Opening 3D Matterport Space for ${prop.title}`)}
                >
                  3D Tour
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>

      {/* Add Property Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add New Exclusive Property"
        description="Publish a new luxury property listing into Codenza Real Estate."
      >
        <form onSubmit={handleCreateProperty} className="space-y-4">
          <Input
            label="Property Title"
            placeholder="e.g. Marina Heights Waterfront Penthouse"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Street Address"
              placeholder="e.g. 15 Admiralty Way"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
            />
            <Input
              label="City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label={`Listing Price (${currency})`}
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />
            <Select
              label="Property Classification"
              value={type}
              onChange={(e) => setType(e.target.value as PropertyType)}
              options={[
                { value: 'residential', label: 'Residential Home / Apartment' },
                { value: 'luxury_villa', label: 'Luxury Villa / Penthouse' },
                { value: 'commercial', label: 'Commercial Office / Retail' },
                { value: 'land', label: 'Development Land' },
              ]}
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Input
              label="Bedrooms"
              type="number"
              value={bedrooms}
              onChange={(e) => setBedrooms(e.target.value)}
            />
            <Input
              label="Bathrooms"
              type="number"
              value={bathrooms}
              onChange={(e) => setBathrooms(e.target.value)}
            />
            <Input
              label="Area (sq ft)"
              type="number"
              value={areaSqFt}
              onChange={(e) => setAreaSqFt(e.target.value)}
            />
          </div>

          <Textarea
            label="Initial Description"
            placeholder="Key architectural and location highlights..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800">
            <Button variant="outline" type="button" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" isLoading={isSubmitting}>
              Publish Listing
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
