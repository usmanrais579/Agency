import React, { useState } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useAppContext } from '@/store/AppContext';
import { 
  CheckCircle2, 
  Building2, 
  Receipt, 
  CreditCard, 
  Database, 
  HardDrive, 
  ShieldCheck, 
  RefreshCw,
  AlertTriangle,
  Download,
  Trash2
} from 'lucide-react';

export function Settings() {
  const { 
    agencySettings, 
    updateSettings, 
    clients,
    projects,
    services,
    tasks,
    payments,
    invoices,
    files,
    refreshRemoteData,
    resetAllData
  } = useAppContext();

  const [activeTab, setActiveTab] = useState<'profile' | 'invoice' | 'banking' | 'database'>('profile');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetConfirmInput, setResetConfirmInput] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [resetSuccessMessage, setResetSuccessMessage] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    agencyName: agencySettings.agencyName,
    email: agencySettings.email,
    phone: agencySettings.phone,
    address: agencySettings.address,
    website: agencySettings.website,
    currencySymbol: agencySettings.currencySymbol,
    currencyCode: agencySettings.currencyCode,
    taxRate: agencySettings.taxRate,
    invoicePrefix: agencySettings.invoicePrefix,
    bankDetails: agencySettings.bankDetails,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings(formData);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleReloadStorage = async () => {
    setIsRefreshing(true);
    await refreshRemoteData();
    setTimeout(() => setIsRefreshing(false), 600);
  };

  const handleExportBackup = () => {
    try {
      const backupPayload = {
        app: 'AgencyPro Digital Marketing CRM',
        version: '1.0.0',
        storageMode: 'Local-First',
        exportedAt: new Date().toISOString(),
        agencySettings,
        clients,
        projects,
        services,
        tasks,
        payments,
        invoices,
        files: files.map(f => ({
          id: f.id,
          name: f.name,
          size: f.size,
          type: f.type,
          clientId: f.clientId,
          projectId: f.projectId,
          uploadedAt: f.uploadedAt,
          storagePath: f.storagePath
        }))
      };

      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupPayload, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `agencypro_backup_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 3500);
    } catch (err) {
      console.error('Failed to export backup JSON:', err);
    }
  };

  const handleExecuteReset = async () => {
    if (resetConfirmInput.trim() !== 'RESET') return;
    setIsResetting(true);
    try {
      await resetAllData();
      setIsResetModalOpen(false);
      setResetConfirmInput('');
      setResetSuccessMessage('Storage successfully restored to initial demonstration data.');
      setTimeout(() => setResetSuccessMessage(null), 4000);
    } catch (err) {
      console.error('Failed to reset storage:', err);
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Agency Settings" 
        description="Configure agency branding, tax rates, invoice parameters, settlement accounts, and persistent storage."
      />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="md:col-span-1">
          <nav className="flex flex-col space-y-1">
            <button 
              onClick={() => setActiveTab('profile')}
              className={`flex items-center gap-2 text-left px-3 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'profile' ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-100'}`}
            >
              <Building2 className="h-4 w-4" /> Agency Profile
            </button>
            <button 
              onClick={() => setActiveTab('invoice')}
              className={`flex items-center gap-2 text-left px-3 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'invoice' ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-100'}`}
            >
              <Receipt className="h-4 w-4" /> Invoicing & Tax
            </button>
            <button 
              onClick={() => setActiveTab('banking')}
              className={`flex items-center gap-2 text-left px-3 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'banking' ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-100'}`}
            >
              <CreditCard className="h-4 w-4" /> Bank Accounts
            </button>
            <button 
              onClick={() => setActiveTab('database')}
              className={`flex items-center gap-2 text-left px-3 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'database' ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-100'}`}
            >
              <Database className="h-4 w-4" /> Storage &amp; Persistence
            </button>
          </nav>
        </div>
        
        <div className="md:col-span-3 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>
                {activeTab === 'profile' && 'Agency Profile & Contact'}
                {activeTab === 'invoice' && 'Invoicing, Currency & Tax Settings'}
                {activeTab === 'banking' && 'Banking & Remittance Information'}
                {activeTab === 'database' && 'Local Storage & Data Management'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {activeTab === 'database' ? (
                <div className="space-y-6">
                  {/* Feedback Messages */}
                  {resetSuccessMessage && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm rounded-lg flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                      <span>{resetSuccessMessage}</span>
                    </div>
                  )}

                  {exportSuccess && (
                    <div className="p-3 bg-blue-50 border border-blue-200 text-blue-800 text-sm rounded-lg flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-blue-600 flex-shrink-0" />
                      <span>JSON backup export generated and downloaded successfully.</span>
                    </div>
                  )}

                  {/* Storage Status Alert */}
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-bold text-emerald-900">Local-First Storage Active</h4>
                      <p className="text-xs text-emerald-700 mt-1">
                        The application operates with a client-side local-first architecture. All records are persistently stored in browser LocalStorage and IndexedDB.
                      </p>
                    </div>
                  </div>

                  {/* Live Stored Data Inventory */}
                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2.5">
                      Stored Records Inventory
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                      <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                        <p className="text-xs text-gray-500">Clients</p>
                        <p className="text-lg font-bold text-gray-900 mt-0.5">{clients.length}</p>
                      </div>
                      <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                        <p className="text-xs text-gray-500">Projects</p>
                        <p className="text-lg font-bold text-gray-900 mt-0.5">{projects.length}</p>
                      </div>
                      <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                        <p className="text-xs text-gray-500">Services</p>
                        <p className="text-lg font-bold text-gray-900 mt-0.5">{services.length}</p>
                      </div>
                      <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                        <p className="text-xs text-gray-500">Tasks</p>
                        <p className="text-lg font-bold text-gray-900 mt-0.5">{tasks.length}</p>
                      </div>
                      <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                        <p className="text-xs text-gray-500">Payments</p>
                        <p className="text-lg font-bold text-emerald-600 mt-0.5">{payments.length}</p>
                      </div>
                      <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                        <p className="text-xs text-gray-500">Invoices</p>
                        <p className="text-lg font-bold text-blue-600 mt-0.5">{invoices.length}</p>
                      </div>
                      <div className="p-3 bg-gray-50 rounded-lg border border-gray-100 col-span-2 sm:col-span-2">
                        <p className="text-xs text-gray-500">Uploaded Files &amp; Media</p>
                        <p className="text-lg font-bold text-purple-600 mt-0.5">{files.length}</p>
                      </div>
                    </div>
                  </div>

                  {/* Architecture Specifications */}
                  <div className="border border-gray-100 rounded-lg overflow-hidden divide-y divide-gray-100 text-sm">
                    <div className="p-3.5 bg-gray-50 flex justify-between items-center">
                      <span className="font-medium text-gray-700">Application Architecture</span>
                      <span className="font-mono text-xs text-gray-900">AgencyPro Digital Marketing CRM v1.0.0</span>
                    </div>
                    <div className="p-3.5 flex justify-between items-center">
                      <span className="font-medium text-gray-700">Storage Mode</span>
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-700 font-semibold">
                        <HardDrive className="h-3.5 w-3.5" /> Client-Side Local-First
                      </span>
                    </div>
                    <div className="p-3.5 bg-gray-50 flex justify-between items-center">
                      <span className="font-medium text-gray-700">Relational Database Engine</span>
                      <span className="font-mono text-xs text-gray-700">
                        Browser LocalStorage (JSON-safe, transactional fallback)
                      </span>
                    </div>
                    <div className="p-3.5 flex justify-between items-center">
                      <span className="font-medium text-gray-700">Media &amp; File Storage</span>
                      <span className="font-mono text-xs text-gray-700">
                        Browser IndexedDB (Binary Blobs)
                      </span>
                    </div>
                    <div className="p-3.5 flex justify-between items-center">
                      <span className="font-medium text-gray-700">Overpayment Protection</span>
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-700 font-semibold">
                        <ShieldCheck className="h-4 w-4" /> Trigger: trg_validate_project_payment
                      </span>
                    </div>
                    <div className="p-3.5 flex justify-between items-center">
                      <span className="font-medium text-gray-700">Data Abstraction Layer</span>
                      <span className="text-xs text-gray-700 font-mono">
                        src/lib/storage/ (Pluggable repository pattern)
                      </span>
                    </div>
                  </div>

                  {/* Data Management Actions */}
                  <div className="space-y-3 pt-2">
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Data Management Actions
                    </h4>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Export Backup JSON */}
                      <div className="p-4 rounded-lg border border-gray-200 bg-white flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-2 font-semibold text-sm text-gray-900 mb-1">
                            <Download className="h-4 w-4 text-blue-600" /> Export Data Backup
                          </div>
                          <p className="text-xs text-gray-500">
                            Download a comprehensive JSON snapshot of all clients, projects, tasks, payments, and invoices.
                          </p>
                        </div>
                        <div className="pt-3">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={handleExportBackup} 
                            className="w-full"
                          >
                            <Download className="h-3.5 w-3.5 mr-1.5" /> Download Backup (JSON)
                          </Button>
                        </div>
                      </div>

                      {/* Reload Storage */}
                      <div className="p-4 rounded-lg border border-gray-200 bg-white flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-2 font-semibold text-sm text-gray-900 mb-1">
                            <RefreshCw className="h-4 w-4 text-emerald-600" /> Synchronize Memory
                          </div>
                          <p className="text-xs text-gray-500">
                            Re-read and synchronize local repository records and recompute active financial aggregations.
                          </p>
                        </div>
                        <div className="pt-3">
                          <Button 
                            onClick={handleReloadStorage}
                            variant="outline"
                            size="sm"
                            disabled={isRefreshing}
                            className="w-full"
                          >
                            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                            {isRefreshing ? 'Synchronizing...' : 'Reload Storage'}
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* Safe Destructive Reset Area */}
                    <div className="p-4 rounded-lg border border-red-100 bg-red-50/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mt-4">
                      <div>
                        <div className="flex items-center gap-2 font-semibold text-sm text-red-900">
                          <AlertTriangle className="h-4 w-4 text-red-600" /> Reset Storage
                        </div>
                        <p className="text-xs text-red-700 mt-0.5">
                          Restore initial demonstration seed records. Requires explicit typed confirmation.
                        </p>
                      </div>
                      <Button 
                        variant="danger" 
                        size="sm"
                        onClick={() => {
                          setResetConfirmInput('');
                          setIsResetModalOpen(true);
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Reset Data...
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {savedSuccess && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm rounded-lg flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Agency settings updated and saved successfully!</span>
                    </div>
                  )}

                  {activeTab === 'profile' && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Agency Brand Name</label>
                        <Input 
                          value={formData.agencyName} 
                          onChange={e => setFormData(prev => ({ ...prev, agencyName: e.target.value }))}
                          required
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Official Email</label>
                          <Input 
                            type="email"
                            value={formData.email} 
                            onChange={e => setFormData(prev => ({ ...prev, email: e.target.value }))}
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Official Phone</label>
                          <Input 
                            value={formData.phone} 
                            onChange={e => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                            required
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Office Address</label>
                        <Input 
                          value={formData.address} 
                          onChange={e => setFormData(prev => ({ ...prev, address: e.target.value }))}
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Website URL</label>
                        <Input 
                          value={formData.website} 
                          onChange={e => setFormData(prev => ({ ...prev, website: e.target.value }))}
                        />
                      </div>
                    </>
                  )}

                  {activeTab === 'invoice' && (
                    <>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Currency Symbol</label>
                          <Input 
                            value={formData.currencySymbol} 
                            onChange={e => setFormData(prev => ({ ...prev, currencySymbol: e.target.value }))}
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Currency Code (ISO)</label>
                          <Input 
                            value={formData.currencyCode} 
                            onChange={e => setFormData(prev => ({ ...prev, currencyCode: e.target.value }))}
                            required
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Default Tax / VAT (%)</label>
                          <Input 
                            type="number"
                            step="0.1"
                            value={formData.taxRate} 
                            onChange={e => setFormData(prev => ({ ...prev, taxRate: parseFloat(e.target.value) || 0 }))}
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Invoice Number Prefix</label>
                          <Input 
                            value={formData.invoicePrefix} 
                            onChange={e => setFormData(prev => ({ ...prev, invoicePrefix: e.target.value }))}
                            required
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {activeTab === 'banking' && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Bank Remittance &amp; Wire Instructions</label>
                        <textarea 
                          rows={4}
                          className="w-full rounded-md border border-gray-300 p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                          value={formData.bankDetails} 
                          onChange={e => setFormData(prev => ({ ...prev, bankDetails: e.target.value }))}
                        />
                        <p className="text-xs text-gray-500 mt-1">This text appears on client invoices and receipts.</p>
                      </div>
                    </>
                  )}

                  <div className="pt-4 border-t border-gray-100 flex justify-end">
                    <Button type="submit">
                      Save Changes
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Confirmation Modal for Destructive Reset */}
      <Modal
        isOpen={isResetModalOpen}
        onClose={() => {
          setIsResetModalOpen(false);
          setResetConfirmInput('');
        }}
        title="Confirm Storage Reset"
      >
        <div className="space-y-4">
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-red-800 space-y-1">
              <p className="font-semibold text-red-900">Warning: Destructive Action</p>
              <p>
                Resetting will restore initial demonstration seed data for clients, projects, tasks, services, payments, and invoices.
              </p>
              <p>
                Any custom records created during your current session will be replaced by demo presets.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Type <strong className="text-red-700 font-mono">RESET</strong> below to confirm:
            </label>
            <Input 
              value={resetConfirmInput}
              onChange={e => setResetConfirmInput(e.target.value)}
              placeholder="RESET"
              className="font-mono"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
            <Button 
              variant="outline" 
              onClick={() => {
                setIsResetModalOpen(false);
                setResetConfirmInput('');
              }}
              disabled={isResetting}
            >
              Cancel
            </Button>
            <Button 
              variant="danger" 
              onClick={handleExecuteReset}
              disabled={resetConfirmInput.trim() !== 'RESET' || isResetting}
            >
              {isResetting ? 'Resetting...' : 'Confirm Reset to Seeds'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
