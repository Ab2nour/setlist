---

database-plugin: basic

---

```yaml:dbfolder
name: new database
description: new description
columns:
  __file__:
    key: __file__
    id: __file__
    input: markdown
    label: File
    accessorKey: __file__
    isMetadata: true
    skipPersist: false
    isDragDisabled: false
    csvCandidate: true
    position: 1
    isHidden: false
    sortIndex: 1
    width: 312
    isSorted: true
    isSortedDesc: true
    config:
      enable_media_view: true
      link_alias_enabled: true
      media_width: 100
      media_height: 100
      isInline: true
      task_hide_completed: true
      footer_type: none
      persist_changes: false
      content_alignment: text-align-left
  Type:
    input: tags
    accessorKey: Type
    key: Type
    id: Type
    label: Type
    position: 3
    skipPersist: false
    isHidden: false
    sortIndex: -1
    width: 200
    options:
      - { label: "humoristique", value: "humoristique", color: "hsl(335, 95%, 90%)"}
      - { label: "chanson-française", value: "chanson française", color: "hsl(236, 95%, 90%)"}
      - { label: "rock", value: "rock", color: "hsl(281, 95%, 90%)"}
      - { label: "heavy-metal", value: "heavy-metal", color: "hsl(245, 95%, 90%)"}
      - { label: "japan", value: "japan", color: "hsl(48, 95%, 90%)"}
      - { label: "anime", value: "anime", color: "hsl(58, 95%, 90%)"}
      - { label: "france", value: "france", color: "hsl(89, 95%, 90%)"}
      - { label: "gipsy", value: "gipsy", color: "hsl(186, 95%, 90%)"}
      - { label: "metalcore", value: "metal", color: "hsl(91, 95%, 90%)"}
      - { label: "power-metal", value: "power-metal", color: "hsl(172, 95%, 90%)"}
      - { label: "rap", value: "rap", color: "hsl(356, 95%, 90%)"}
    config:
      enable_media_view: true
      link_alias_enabled: true
      media_width: 100
      media_height: 100
      isInline: false
      task_hide_completed: true
      footer_type: none
      persist_changes: false
      option_source: manual
      content_alignment: text-align-left
  partie_instrumentale:
    input: tags
    accessorKey: partie_instrumentale
    key: partie_instrumentale
    id: partie_instrumentale
    label: partie instrumentale
    position: 4
    skipPersist: false
    isHidden: false
    sortIndex: -1
    options:
      - { label: "intro", value: "intro", color: "hsl(175, 95%, 90%)"}
    config:
      enable_media_view: true
      link_alias_enabled: true
      media_width: 100
      media_height: 100
      isInline: false
      task_hide_completed: true
      footer_type: none
      persist_changes: false
  Auteur:
    input: text
    accessorKey: Auteur
    key: Auteur
    id: Auteur
    label: Auteur
    position: 2
    skipPersist: false
    isHidden: false
    sortIndex: -1
    width: 144
    isSorted: false
    isSortedDesc: false
    config:
      enable_media_view: true
      link_alias_enabled: true
      media_width: 100
      media_height: 100
      isInline: false
      task_hide_completed: true
      footer_type: none
      persist_changes: false
      content_alignment: text-align-left
  __created__:
    key: __created__
    id: __created__
    input: metadata_time
    label: Created
    accessorKey: __created__
    isMetadata: true
    isDragDisabled: false
    skipPersist: false
    csvCandidate: true
    position: 6
    isHidden: false
    sortIndex: -1
    config:
      enable_media_view: true
      link_alias_enabled: true
      media_width: 100
      media_height: 100
      isInline: false
      task_hide_completed: true
      footer_type: none
      persist_changes: false
  __modified__:
    key: __modified__
    id: __modified__
    input: metadata_time
    label: Modified
    accessorKey: __modified__
    isMetadata: true
    isDragDisabled: false
    skipPersist: false
    csvCandidate: true
    position: 5
    isHidden: false
    sortIndex: -1
    config:
      enable_media_view: true
      link_alias_enabled: true
      media_width: 100
      media_height: 100
      isInline: false
      task_hide_completed: true
      footer_type: none
      persist_changes: false
  Apprentissage:
    input: select
    accessorKey: Apprentissage
    key: Apprentissage
    id: Apprentissage
    label: Apprentissage
    position: 100
    skipPersist: false
    isHidden: false
    sortIndex: -1
    options:
      - { label: "todo", value: "todo", color: "hsl(184, 95%, 90%)"}
      - { label: "soirée", value: "soirée", color: "hsl(219, 95%, 90%)"}
      - { label: "début", value: "début", color: "hsl(351, 95%, 90%)"}
      - { label: "presque-entier", value: "presque-entier", color: "hsl(153, 95%, 90%)"}
    config:
      enable_media_view: true
      link_alias_enabled: true
      media_width: 100
      media_height: 100
      isInline: false
      task_hide_completed: true
      footer_type: none
      persist_changes: false
  langue:
    input: tags
    accessorKey: langue
    key: langue
    id: langue
    label: langue
    position: 100
    skipPersist: false
    isHidden: false
    sortIndex: -1
    options:
      - { label: "portugais", value: "portugais", color: "hsl(316, 95%, 90%)"}
      - { label: "espagnol", value: "espagnol", color: "hsl(90, 95%, 90%)"}
      - { label: "japonais", value: "japonais", color: "hsl(91, 95%, 90%)"}
      - { label: "français", value: "français", color: "hsl(180, 95%, 90%)"}
      - { label: "anglais", value: "anglais", color: "hsl(238, 95%, 90%)"}
      - { label: "italien", value: "italien", color: "hsl(344, 95%, 90%)"}
      - { label: "roumain", value: "roumain", color: "hsl(194, 95%, 90%)"}
    config:
      enable_media_view: true
      link_alias_enabled: true
      media_width: 100
      media_height: 100
      isInline: false
      task_hide_completed: true
      footer_type: none
      persist_changes: false
      option_source: manual
  pays:
    input: tags
    accessorKey: pays
    key: pays
    id: pays
    label: pays
    position: 100
    skipPersist: false
    isHidden: false
    sortIndex: -1
    options:
      - { label: "Brésil", value: "Brésil", color: "hsl(71, 95%, 90%)"}
    config:
      enable_media_view: true
      link_alias_enabled: true
      media_width: 100
      media_height: 100
      isInline: false
      task_hide_completed: true
      footer_type: none
      persist_changes: false
config:
  remove_field_when_delete_column: false
  cell_size: normal
  sticky_first_column: false
  group_folder_column: 
  remove_empty_folders: false
  automatically_group_files: false
  hoist_files_with_empty_attributes: true
  show_metadata_created: true
  show_metadata_modified: true
  show_metadata_tasks: false
  show_metadata_inlinks: false
  show_metadata_outlinks: false
  show_metadata_tags: false
  source_data: current_folder
  source_form_result: 
  source_destination_path: /
  row_templates_folder: /
  current_row_template: musique 🎵/guitare-chant 🎤🎸/playlists/_template.md
  pagination_size: 200
  font_size: 16
  enable_js_formulas: false
  formula_folder_path: /
  inline_default: false
  inline_new_position: last_field
  date_format: yyyy-MM-dd
  datetime_format: "yyyy-MM-dd HH:mm:ss"
  metadata_date_format: "yyyy-MM-dd HH:mm:ss"
  enable_footer: false
  implementation: default
filters:
  enabled: false
  conditions:
```
