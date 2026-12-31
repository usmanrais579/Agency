import React, { useState, useRef } from 'react';
import { useAppContext } from '../store/AppContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Modal } from '../components/ui/Modal';
import { 
  FileText, 
  Image as ImageIcon, 
  Film, 
  FileCode, 
  Trash2, 
  ExternalLink, 
  UploadCloud, 
  Search,
  HardDrive,
  Download,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Lock
} from 'lucide-react';

export function Files() {
  const { 
    files, 
    clients, 
    projects, 
    uploadRealFile, 
    deleteFile 
  } = useAppContext();

  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState('ALL');
  const [clientFilter, setClientFilter] = useState('All');
  const [projectFilter, setProjectFilter] = useState('All');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadClientId, setUploadClientId] = useState('');
  const [uploadProjectId, setUploadProjectId] = useState('');
  const [customFileName, setCustomFileName] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (type: string) => {
    if (type.includes('image')) return <ImageIcon className="h-6 w-6 text-blue-500" />;
    if (type.includes('pdf') || type.includes('doc')) return <FileText className="h-6 w-6 text-red-500" />;
    if (type.includes('video')) return <Film className="h-6 w-6 text-purple-500" />;
    return <FileCode className="h-6 w-6 text-emerald-500" />;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      if (!customFileName) {
        setCustomFileName(file.name);
      }
      setUploadError(null);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError('Please choose a file to upload.');
      return;
    }
    if (!uploadClientId) {
      setUploadError('Please select a client for this asset.');
      return;
    }

    setIsUploading(true);
    setUploadError(null);
    setUploadSuccess(null);

    try {
      const result = await uploadRealFile(selectedFile, {
        clientId: uploadClientId,
        projectId: uploadProjectId || undefined,
        name: customFileName.trim() || selectedFile.name,
      });

      if (!result.success) {
        setUploadError(result.error || 'File upload failed.');
        setIsUploading(false);
        return;
      }

      setUploadSuccess(`Asset "${result.fileAsset?.name}" uploaded successfully!`);
      setSelectedFile(null);
      setCustomFileName('');
      setUploadProjectId('');
      if (fileInputRef.current) fileInputRef.current.value = '';

      setTimeout(() => {
        setIsUploadModalOpen(false);
        setUploadSuccess(null);
      }, 1500);
    } catch (err: any) {
      setUploadError(err.message || 'Unexpected upload error.');
    } finally {
      setIsUploading(false);
    }
  };

  const filteredFiles = files.filter(file => {
    const client = clients.find(c => c.id === file.clientId);
    const clientName = client ? client.name.toLowerCase() : '';
    const matchesSearch = file.name.toLowerCase().includes(search.toLowerCase()) || 
                          clientName.includes(search.toLowerCase());
    const matchesClient = clientFilter === 'All' || file.clientId === clientFilter;
    const matchesProject = projectFilter === 'All' || file.projectId === projectFilter;

    if (!matchesClient || !matchesProject) return false;
    if (selectedType === 'ALL') return matchesSearch;
    if (selectedType === 'IMAGES') return matchesSearch && file.type.includes('image');
    if (selectedType === 'DOCS') return matchesSearch && (file.type.includes('pdf') || file.type.includes('doc'));
    if (selectedType === 'VIDEOS') return matchesSearch && file.type.includes('video');
    return matchesSearch;
  });

  const totalStorageBytes = files.reduce((acc, curr) => acc + (curr.size || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header with Local Storage Status Indicator */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-gray-900">Digital Asset Manager</h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
              <HardDrive className="h-3 w-3" /> Local Storage Mode (IndexedDB &amp; Metadata)
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Store, manage, and preview client creative assets, deliverables, and documents locally.
          </p>
        </div>

        <Button 
          onClick={() => {
            setUploadError(null);
            setUploadSuccess(null);
            setIsUploadModalOpen(true);
          }}
          className="flex items-center gap-2"
        >
          <UploadCloud className="h-4 w-4" /> Upload Asset
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-1 space-y-4">
          <Card className="p-4">
            <h3 className="text-xs font-semibold uppercase text-gray-500 tracking-wider mb-3">Storage Metrics</h3>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs text-gray-600 mb-1">
                  <span>Total Space Used</span>
                  <span className="font-medium text-gray-900">{formatFileSize(totalStorageBytes)}</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${Math.min(100, (totalStorageBytes / (1024 * 1024 * 100)) * 100)}%` }} />
                </div>
              </div>
              <div className="pt-2 border-t border-gray-100 flex justify-between text-xs text-gray-600">
                <span>Total Assets:</span>
                <span className="font-bold text-gray-900">{files.length}</span>
              </div>
              <div className="flex justify-between text-xs text-gray-600">
                <span>Storage Bucket:</span>
                <span className="font-mono text-gray-700">agency-files</span>
              </div>
            </div>

            <h3 className="text-xs font-semibold uppercase text-gray-500 tracking-wider mt-6 mb-3">Asset Categories</h3>
            <div className="space-y-1">
              {[
                { id: 'ALL', label: 'All Files', count: files.length },
                { id: 'DOCS', label: 'Documents & Briefs', count: files.filter(f => f.type.includes('pdf') || f.type.includes('doc')).length },
                { id: 'IMAGES', label: 'Images & Creatives', count: files.filter(f => f.type.includes('image')).length },
                { id: 'VIDEOS', label: 'Video Deliverables', count: files.filter(f => f.type.includes('video')).length },
              ].map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedType(cat.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    selectedType === cat.id 
                      ? 'bg-blue-50 text-blue-700' 
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <span>{cat.label}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${selectedType === cat.id ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-600'}`}>
                    {cat.count}
                  </span>
                </button>
              ))}
            </div>
          </Card>
        </div>

        {/* Files Grid */}
        <div className="md:col-span-3 space-y-4">
          <Card className="p-3 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search files by name or client..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select 
              value={clientFilter} 
              onChange={e => {
                setClientFilter(e.target.value);
                setProjectFilter('All');
              }}
              className="w-full sm:w-44"
            >
              <option value="All">All Clients</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
            <Select 
              value={projectFilter} 
              onChange={e => setProjectFilter(e.target.value)}
              className="w-full sm:w-44"
              disabled={clientFilter !== 'All' && projects.filter(p => p.clientId === clientFilter).length === 0}
            >
              <option value="All">All Projects</option>
              {(clientFilter === 'All' ? projects : projects.filter(p => p.clientId === clientFilter)).map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </Select>
          </Card>

          {filteredFiles.length === 0 ? (
            <Card>
              <div className="p-12 text-center flex flex-col items-center justify-center">
                <div className="h-16 w-16 bg-blue-50 rounded-full flex items-center justify-center mb-4 text-blue-600">
                  <UploadCloud className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-medium text-gray-900">No files found</h3>
                <p className="text-sm text-gray-500 mt-1 mb-6 max-w-sm mx-auto">
                  {search ? 'No files match your search query.' : 'Upload client design files, briefs, and deliverables.'}
                </p>
                <Button onClick={() => setIsUploadModalOpen(true)}>Upload Asset Now</Button>
              </div>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredFiles.map((file) => {
                const client = clients.find(c => c.id === file.clientId);
                const project = projects.find(p => p.id === file.projectId);
                return (
                  <Card key={file.id} className="overflow-hidden hover:shadow-md transition-shadow flex flex-col justify-between">
                    <div className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100 flex-shrink-0">
                          {getFileIcon(file.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate" title={file.name}>
                            {file.name}
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {formatFileSize(file.size)} • {new Date(file.uploadedAt).toLocaleDateString()}
                          </p>
                          <p className="text-xs text-blue-600 font-medium truncate mt-1">
                            {client?.name} {project ? `• ${project.name}` : ''}
                          </p>
                          {file.storagePath ? (
                            <p className="text-[10px] text-emerald-600 font-mono mt-1 truncate" title={file.storagePath}>
                              ✓ agency-files/{file.storagePath.split('/').pop()}
                            </p>
                          ) : (
                            <p className="text-[10px] text-gray-400 font-mono mt-1 truncate">
                              • Local Asset
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 flex justify-between items-center text-xs">
                      <a 
                        href={file.url} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="text-gray-600 hover:text-blue-600 flex items-center gap-1 font-medium"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Open / Download
                      </a>
                      <button 
                        onClick={() => {
                          if (confirm(`Are you sure you want to delete "${file.name}"?`)) {
                            deleteFile(file.id);
                          }
                        }}
                        className="text-gray-400 hover:text-red-600 p-1 rounded transition-colors"
                        title="Delete asset"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Upload File to Storage Modal */}
      <Modal 
        isOpen={isUploadModalOpen} 
        onClose={() => !isUploading && setIsUploadModalOpen(false)} 
        title="Upload Asset to Storage"
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          {uploadError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 text-xs text-red-700">
              <AlertTriangle className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
              <span>{uploadError}</span>
            </div>
          )}

          {uploadSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-start gap-2 text-xs text-emerald-700">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <span>{uploadSuccess}</span>
            </div>
          )}

          {/* File Picker */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Select File *</label>
            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-blue-400 transition-colors">
              <div className="space-y-1 text-center">
                <UploadCloud className="mx-auto h-10 w-10 text-gray-400" />
                <div className="flex text-sm text-gray-600 justify-center">
                  <label className="relative cursor-pointer rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none">
                    <span>Browse file</span>
                    <input 
                      ref={fileInputRef}
                      type="file" 
                      className="sr-only" 
                      onChange={handleFileChange}
                      disabled={isUploading}
                    />
                  </label>
                  <p className="pl-1">or drag and drop</p>
                </div>
                <p className="text-xs text-gray-500">PDF, PNG, JPG, MP4, DOCX up to 50MB</p>
                {selectedFile && (
                  <div className="mt-2 text-xs font-semibold text-gray-800 bg-blue-50 py-1.5 px-3 rounded-md border border-blue-200 inline-block">
                    Selected: {selectedFile.name} ({formatFileSize(selectedFile.size)})
                  </div>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Display Asset Name</label>
            <Input 
              placeholder="e.g. Website Mockup Final v2.png"
              value={customFileName}
              onChange={e => setCustomFileName(e.target.value)}
              disabled={isUploading}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Target Client *</label>
              <Select 
                value={uploadClientId} 
                onChange={e => setUploadClientId(e.target.value)}
                required
                disabled={isUploading}
              >
                <option value="">-- Choose Client --</option>
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.name} ({c.businessName})</option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Project (Optional)</label>
              <Select 
                value={uploadProjectId} 
                onChange={e => setUploadProjectId(e.target.value)}
                disabled={isUploading}
              >
                <option value="">-- General Client Asset --</option>
                {projects
                  .filter(p => !uploadClientId || p.clientId === uploadClientId)
                  .map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
              </Select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setIsUploadModalOpen(false)}
              disabled={isUploading}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={isUploading || !selectedFile || !uploadClientId}
              className="flex items-center gap-2"
            >
              {isUploading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" /> Uploading to Storage...
                </>
              ) : (
                <>
                  <UploadCloud className="h-4 w-4" /> Upload Asset
                </>
              )}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
