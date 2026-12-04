import React from 'react';
import {
  FilePlus,
  Trash2,
  Copy,
  ChevronLeft,
  ChevronRight,
  Plus,
  Move,
  Lock,
  Eye,
  CheckCircle2,
  Workflow,
  PenTool,
  Upload,
  Layers,
  Heading as HeadingIcon,
  AlignLeft,
} from 'lucide-react';
import {
  FormSchemaDefinition,
  FormPageDefinition,
  FormFieldDefinition,
  FormFieldLayout,
  FieldType,
} from '../../types/formBuilderTypes';

interface FormCanvasProps {
  schema: FormSchemaDefinition;
  activePageIndex: number;
  activeSectionId: string | null;
  selectedFieldId: string | null;
  onSelectPage: (index: number) => void;
  onAddPage: () => void;
  onDeletePage: (index: number) => void;
  onUpdatePageTitle: (index: number, title: string) => void;
  onUpdatePageDescription: (index: number, description: string) => void;
  onSelectSection: (sectionId: string) => void;
  onAddSection: (pageIndex: number) => void;
  onUpdateSectionTitle: (pageIndex: number, sectionIndex: number, title: string) => void;
  onDeleteSection: (pageIndex: number, sectionIndex: number) => void;
  onSelectField: (field: FormFieldDefinition, sectionId: string) => void;
  onDeleteField: (fieldId: string) => void;
  onDuplicateField: (field: FormFieldDefinition) => void;
  onMoveField: (fieldId: string, direction: 'UP' | 'DOWN') => void;
  onAddFieldToSection: (sectionId: string, type?: FieldType) => void;
}

export const FormCanvas: React.FC<FormCanvasProps> = ({
  schema,
  activePageIndex,
  activeSectionId,
  selectedFieldId,
  onSelectPage,
  onAddPage,
  onDeletePage,
  onUpdatePageTitle,
  onUpdatePageDescription,
  onSelectSection,
  onAddSection,
  onUpdateSectionTitle,
  onDeleteSection,
  onSelectField,
  onDeleteField,
  onDuplicateField,
  onMoveField,
  onAddFieldToSection,
}) => {
  const activePage = schema.pages[activePageIndex] || schema.pages[0];

  const getWidthClass = (width: FormFieldLayout) => {
    switch (width) {
      case '1_COL':
        return 'col-span-12 md:col-span-4';
      case '2_COL':
        return 'col-span-12 md:col-span-6';
      case '3_COL':
        return 'col-span-12 md:col-span-8';
      case 'FULL_WIDTH':
      default:
        return 'col-span-12';
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-100/70 overflow-hidden">
      {/* Page Tabs Bar */}
      <div className="bg-white border-b border-slate-200 px-4 flex items-center justify-between overflow-x-auto">
        <div className="flex items-center space-x-1.5 py-2">
          {schema.pages.map((page, idx) => (
            <div
              key={page.id}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${activePageIndex === idx
                ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              onClick={() => onSelectPage(idx)}
            >
              <span className="w-4 h-4 rounded-full bg-white/20 text-center text-[10px] flex items-center justify-center">
                {idx + 1}
              </span>
              <input
                type="text"
                value={page.title}
                onChange={(e) => onUpdatePageTitle(idx, e.target.value)}
                onClick={(e) => e.stopPropagation()}
                className={`bg-transparent font-bold focus:outline-none border-b border-transparent focus:border-white text-xs max-w-[140px] truncate ${activePageIndex === idx ? 'text-white' : 'text-slate-800'
                  }`}
              />
              {schema.pages.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeletePage(idx);
                  }}
                  className={`p-0.5 rounded hover:bg-black/10 transition-colors ${activePageIndex === idx ? 'text-white' : 'text-slate-400 hover:text-rose-600'
                    }`}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}

          <button
            type="button"
            onClick={onAddPage}
            className="px-3 py-1.5 bg-slate-50 hover:bg-blue-50 text-blue-600 border border-dashed border-blue-300 rounded-xl text-xs font-bold transition-colors flex items-center space-x-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Page</span>
          </button>
        </div>

        <div className="text-[11px] font-semibold text-slate-500">
          Page {activePageIndex + 1} of {schema.pages.length}
        </div>
      </div>

      {/* Canvas Paper Scroll Area */}
      <div className="flex-1 p-6 overflow-y-auto">
        <div className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-2xl shadow-sm p-8 space-y-6">
          {/* Active Page Header */}
          <div className="pb-4 border-b border-slate-200 space-y-1.5">
            <div className="flex items-center space-x-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Page Title:</span>
              <input
                type="text"
                value={activePage?.title || ''}
                onChange={(e) => onUpdatePageTitle(activePageIndex, e.target.value)}
                placeholder="Page Title"
                className="text-lg font-black text-slate-900 w-full bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-500 focus:outline-none transition-colors"
              />
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Description:</span>
              <input
                type="text"
                value={activePage?.description ?? ''}
                onChange={(e) => onUpdatePageDescription(activePageIndex, e.target.value)}
                placeholder="Enter section description / instructions for this page..."
                className="text-xs text-slate-600 w-full bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-500 focus:outline-none transition-colors py-0.5"
              />
            </div>
          </div>

          {/* Sections & Fields */}
          <div className="space-y-6">
            {activePage?.sections?.map((section, secIdx) => {
              const isSecActive = activeSectionId === section.id;

              return (
                <div
                  key={section.id}
                  onClick={() => onSelectSection(section.id)}
                  className={`p-5 rounded-2xl border-2 transition-all space-y-4 ${isSecActive
                    ? 'border-blue-500 bg-blue-50/15 shadow-sm ring-2 ring-blue-500/10'
                    : 'border-slate-200 bg-slate-50/30 hover:border-slate-300'
                    }`}
                >
                  {/* Section Top Header */}
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                    <div className="flex items-center space-x-2 flex-1">
                      <span className="w-5 h-5 rounded-md bg-slate-200 text-slate-700 font-mono text-[10px] font-bold flex items-center justify-center">
                        {secIdx + 1}
                      </span>
                      <input
                        type="text"
                        value={section.title || ''}
                        onChange={(e) => onUpdateSectionTitle(activePageIndex, secIdx, e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        placeholder={`Section ${secIdx + 1} Title`}
                        className="text-xs font-bold text-slate-800 uppercase tracking-wider bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-500 focus:outline-none transition-colors py-0.5 flex-1 max-w-xs"
                      />
                      {isSecActive && (
                        <span className="text-[10px] bg-blue-100 text-blue-700 font-semibold px-2 py-0.5 rounded-full border border-blue-200">
                          Active Section (Palette adds here)
                        </span>
                      )}
                    </div>

                    <div className="flex items-center space-x-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSection(section.id);
                          onAddFieldToSection(section.id, 'TEXT');
                        }}
                        title="Add Field to this section"
                        className="px-2.5 py-1 text-xs font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100/80 border border-blue-200 rounded-lg flex items-center space-x-1 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Field</span>
                      </button>

                      {activePage.sections.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteSection(activePageIndex, secIdx)}
                          title="Delete Section"
                          className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Section Fields Grid */}
                  {section.fields.length > 0 ? (
                    <div className="grid grid-cols-12 gap-4">
                      {section.fields.map((field) => {
                        const isSelected = selectedFieldId === field.id;
                        const widthClass = getWidthClass(field.width);

                        return (
                          <div
                            key={field.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectField(field, section.id);
                            }}
                            className={`${widthClass} group relative p-4 rounded-xl border-2 transition-all cursor-pointer ${isSelected
                              ? 'border-blue-600 bg-blue-50/20 shadow-md ring-2 ring-blue-500/20'
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                              }`}
                          >
                            {/* Floating Field Controls */}
                            <div className="absolute top-2 right-2 flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 backdrop-blur-sm border border-slate-200 rounded-lg p-0.5 shadow-sm">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onMoveField(field.id, 'UP');
                                }}
                                title="Move Up"
                                className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-900"
                              >
                                <ChevronLeft className="w-3 h-3 rotate-90" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onMoveField(field.id, 'DOWN');
                                }}
                                title="Move Down"
                                className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-900"
                              >
                                <ChevronRight className="w-3 h-3 rotate-90" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDuplicateField(field);
                                }}
                                title="Duplicate"
                                className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-blue-600"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteField(field.id);
                                }}
                                title="Delete"
                                className="p-1 hover:bg-rose-50 rounded text-slate-400 hover:text-rose-600"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>

                            {/* Field Preview Rendering */}
                            <div className="space-y-1.5">
                              <div className="flex items-center space-x-1.5">
                                <span className="text-xs font-bold text-slate-800">
                                  {field.label || 'Untitled Field'}
                                </span>
                                {field.required && (
                                  <span className="text-rose-500 font-bold text-xs">*</span>
                                )}
                                {field.condition && (
                                  <span className="inline-flex items-center space-x-0.5 text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded">
                                    <Workflow className="w-2.5 h-2.5" />
                                    <span>Rule</span>
                                  </span>
                                )}
                              </div>

                              {field.description && (
                                <p className="text-[11px] text-slate-400">{field.description}</p>
                              )}

                              {/* Interactive Lookalike Input */}
                              {field.type === 'TEXTAREA' ? (
                                <div className="h-16 bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs text-slate-400">
                                  {field.placeholder || 'Long text paragraph entry...'}
                                </div>
                              ) : field.type === 'SELECT' ? (
                                <div className="h-9 bg-slate-50 border border-slate-200 rounded-lg px-3 flex items-center justify-between text-xs text-slate-400">
                                  <span>{field.placeholder || '-- Select Option --'}</span>
                                  <span className="text-slate-400">▼</span>
                                </div>
                              ) : field.type === 'YES_NO' ? (
                                <div className="flex space-x-2">
                                  <div className="px-4 py-1.5 bg-blue-50 border border-blue-300 rounded-lg text-xs font-bold text-blue-800">
                                    Yes
                                  </div>
                                  <div className="px-4 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-600">
                                    No
                                  </div>
                                </div>
                              ) : field.type === 'SIGNATURE' ? (
                                <div className="h-20 bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl flex items-center justify-center text-xs text-slate-400 space-x-2">
                                  <PenTool className="w-4 h-4 text-blue-500" />
                                  <span>Digital Signature Pad Area</span>
                                </div>
                              ) : field.type === 'FILE' || field.type === 'MULTI_FILE' ? (
                                <div className="h-16 bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl flex items-center justify-center text-xs text-slate-400 space-x-2">
                                  <Upload className="w-4 h-4 text-blue-500" />
                                  <span>Upload documents here</span>
                                </div>
                              ) : (
                                <div className="h-9 bg-slate-50 border border-slate-200 rounded-lg px-3 flex items-center text-xs text-slate-400 font-medium">
                                  {field.placeholder || `Enter ${field.label.toLowerCase()}...`}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectSection(section.id);
                        onAddFieldToSection(section.id, 'TEXT');
                      }}
                      className="p-8 border-2 border-dashed border-slate-200 hover:border-blue-300 rounded-xl flex flex-col items-center justify-center text-center text-slate-400 space-y-1.5 transition-colors cursor-pointer bg-white hover:bg-blue-50/20"
                    >
                      <Plus className="w-6 h-6 text-slate-400" />
                      <span className="text-xs font-bold text-slate-600">This section has no fields yet</span>
                      <p className="text-[11px] text-slate-400">
                        Click here to add a text field, or choose components from the left palette.
                      </p>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Add Section Button */}
            <div className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={() => onAddSection(activePageIndex)}
                className="px-4 py-2 border-2 border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50/40 text-slate-600 hover:text-blue-600 rounded-xl text-xs font-bold flex items-center space-x-2 transition-all shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Add Another Section to this Page</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
