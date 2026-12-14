// Current-pair migration census; extracted from reviewed Stage49 collector, plus 1.3.0 hints.
// Offline source inventory only; consumer reachability is verified separately.
const pointer = (base, ...pieces) => '/' + [base, ...pieces].flat().map(x => String(x).replace(/~/g, '~0').replace(/\//g, '~1')).join('/');
const truthyString = x => typeof x === 'string' && x.trim().length > 0;
export function collectPairs(pins) {
  const occurrences = new Map();
  const review = [];
  const sourceCatalogKeys = new Set();
  const duplicateSlotPairs = new Map();
  function add(pin, location, slot, original, category, renderer, options = {}) {
    if (!truthyString(original)) return;
    const key = slot + '\0' + original;
    sourceCatalogKeys.add(slot);
    const source = { edition: pin.edition, schemaHash: pin.schemaHash,
      sourcePointer: location, sourceFile: pin.file };
    const row = occurrences.get(key) ?? {
      slot, original, category, renderer,
      rendererEvidence: options.rendererEvidence ?? 'static-source-path',
      view: options.view ?? null, mode: options.mode ?? null,
      availability: options.availability ?? 'requires-edition-and-permissions-review',
      locations: [],
    };
    row.locations.push(source);
    occurrences.set(key, row);
    if (!duplicateSlotPairs.has(slot)) duplicateSlotPairs.set(slot, new Set());
    duplicateSlotPairs.get(slot).add(original);
  }
  const all = (o) => o && typeof o === 'object' ? Object.entries(o) : [];
  function stableKey(action, seen) {
    let identity;
    switch (action.type) {
      case 'view': identity = 'view:' + action.objectName + ':' + action.label; break;
      case 'query': identity = 'query:' + action.objectName + ':' + action.fieldName + ':' + action.label; break;
      default: identity = action.type + ':' + (action.label ?? '');
    }
    const count = seen.get(identity) ?? 0;
    seen.set(identity, count + 1);
    return count === 0 ? identity : identity + '#' + count;
  }
  function layoutTree(pin, data, items, section, route, idxBase) {
    for (const [i, item] of items.entries()) {
      const ptr = idxBase + '/' + i;
      if (item.type === 'link') {
        add(pin, ptr + '/name', 'nav/link/' + section + '/' + item.viewName,
          item.name, 'navigation', 'schemaStore.walkLayouts', { view: item.viewName });
      } else if (item.type === 'container') {
        const context = route + '/' + item.name;
        add(pin, ptr + '/name', 'nav/container/' + context,
          item.name, 'navigation', 'schemaStore.walkLayouts');
        layoutTree(pin, data, item.items ?? [], section, context, ptr + '/items');
      }
    }
  }
  function collectSchema(pin) {
    const data = pin.data;
    for (const [i, layout] of (data.layouts ?? []).entries()) {
      const base = '/layouts/' + i;
      add(pin, base + '/name', 'layout/' + layout.name, layout.name,
        'navigation', 'schemaStore.walkLayouts');
      for (const [j, item] of (layout.items ?? []).entries()) {
        const ptr = base + '/items/' + j;
        if (item.link) {
          add(pin, ptr + '/link/name', 'nav/link/' + layout.name + '/' + item.link.viewName,
            item.link.name, 'navigation', 'schemaStore.walkLayouts', {view:item.link.viewName});
        } else if (item.container) {
          const ctx = layout.name + '/' + item.container.name;
          add(pin, ptr + '/container/name', 'nav/container/' + ctx,
            item.container.name, 'navigation', 'schemaStore.walkLayouts');
          layoutTree(pin, data, item.container.items ?? [], layout.name, ctx,
            ptr + '/container/items');
        }
      }
    }
    for (const [name, obj] of all(data.objects)) {
      add(pin, pointer('objects',name,'description'), 'object/' + name + '/description',
        obj.description, 'object', 'schemaStore.searchIndex|DynamicForm', { view:name });
    }
    for (const [name, entry] of all(data.schemas)) {
      if (entry.type !== 'multiple') continue;
      for (const [i, v] of (entry.variants ?? []).entries()) {
        add(pin, pointer('schemas',name,'variants',i,'label'),
          'variant/' + name + '/' + v.name + '/label', v.label,
          'variant', 'VariantSelect|ObjectValue', {view:name});
        add(pin, pointer('schemas',name,'variants',i,'explanation'),
          'variant/' + name + '/' + v.name + '/explanation', v.explanation,
          'variant-explanation', 'VariantSelect|FieldValue', {view:name});
      }
    }
    for (const [name, item] of all(data.fields)) {
      for (const [field, value] of all(item.properties)) {
        add(pin, pointer('fields',name,'properties',field,'description'),
          'field/' + name + '/' + field + '/description', value.description,
          'field-description', 'FieldRow|DynamicView|ObjectValue',
          {view:name, mode:'form-or-readonly'});
        add(pin, pointer('fields',name,'properties',field,'patternHint'),
          'field/' + name + '/' + field + '/patternHint', value.patternHint,
          'field-pattern-hint', name === 'x:BookingProfile' && field === 'slug'
            ? 'formLogic.validation|ProfileHeaderRow' : 'formLogic.validation',
          {view:name, mode:'form'});
      }
    }
    for (const [name, form] of all(data.forms)) {
      const base = pointer('forms',name);
      add(pin, base + '/title', 'form/' + name + '/title', form.title,
        'form', 'DynamicForm.title', {view:name,mode:'form'});
      add(pin, base + '/subtitle', 'form/' + name + '/subtitle', form.subtitle,
        'form', 'DynamicForm.subtitle', {view:name,mode:'form'});
      for (const [i, sec] of (form.sections ?? []).entries()) {
        add(pin, base + '/sections/' + i + '/title',
          'form/' + name + '/section/section-' + i, sec.title,
          'form-section', 'FormSections|DynamicView', {view:name,mode:'form-or-readonly'});
        for (const [j, field] of (sec.fields ?? []).entries()) {
          const baseField = base + '/sections/' + i + '/fields/' + j;
          for (const [prop, suffix] of [
            ['label',''], ['keyLabel','/keyLabel'], ['valueLabel','/valueLabel'],
            ['placeholder','/placeholder']
          ]) {
            add(pin, baseField + '/' + prop,
              'form/' + name + '/field/' + field.name + suffix,
              field[prop], 'form-field-' + prop,
              'FieldRow|FormSections|DynamicView', {view:name,mode:'form-or-readonly'});
          }
        }
      }
    }
    for (const [name, list] of all(data.lists)) {
      const base = pointer('lists',name);
      for (const [prop,slot] of [
        ['title','title'],['subtitle','subtitle'],['singularName','singular'],
        ['pluralName','plural']
      ]) add(pin,base+'/'+prop,'list/'+name+'/'+slot,list[prop],
        'list','DynamicList|Pagination',{view:name,mode:'list'});
      for (const [i, col] of (list.columns ?? []).entries()) {
        add(pin,base+'/columns/'+i+'/label', 'list/'+name+'/column/'+col.name,
          col.label,'list-column','ColumnHeader',{view:name,mode:'list'});
      }
      for (const [i, filter] of (list.filters ?? []).entries()) {
        add(pin,base+'/filters/'+i+'/label', 'list/'+name+'/filter/'+filter.field,
          filter.label,'list-filter','FilterBar',{view:name,mode:'list'});
      }
      for (const [kind,actions] of [['itemAction',list.itemActions],['massAction',list.massActions]]) {
        const seen = new Map();
        for (const [i, action] of (actions ?? []).entries()) {
          if (action.type === 'separator') continue;
          const k = stableKey(action,seen);
          const labelPtr = kind === 'itemAction'?'itemActions':'massActions';
          const isNav = kind === 'itemAction' && (action.type === 'view'||action.type === 'query');
          add(pin,base+'/'+labelPtr+'/'+i+'/label',
            isNav ? 'list/'+name+'/action/'+action.objectName :
              'list/'+name+'/'+kind+'/'+k+'/label',
            action.label,'list-action',isNav?'RowActions.navigate':
              'RowActions|MassActionBar|DynamicList.confirm',
            {view:name,mode:'list',availability:'permission-dependent'});
        }
      }
    }
    for (const [name, values] of all(data.enums)) {
      for (const [i, val] of (values ?? []).entries()) {
        add(pin,pointer('enums',name,i,'label'),
          'enum/'+name+'/'+val.name+'/label',val.label,'enum',
          'EnumValue|ScalarLabel|Select', {mode:'enum'});
        if (val.explanation) {
          add(pin,pointer('enums',name,i,'explanation'),
            'enum/'+name+'/'+val.name+'/explanation', val.explanation,
            'enum-explanation','UNKNOWN-RENDERER',
            {rendererEvidence:'needs-ui-adapter-review'});
        }
      }
    }
    for (const [i,d] of (data.dashboards ?? []).entries()) {
      const base='/dashboards/'+i;
      add(pin,base+'/label','dashboard/'+d.id+'/label',d.label,
        'dashboard','DashboardView',{view:'Dashboard/'+d.id});
      const modern=d.items?.length>0;
      const items=modern?d.items:[
        ...(d.cards??[]).map(x=>({type:'stat',...x})),
        ...(d.charts??[]).map(x=>({type:'chart',...x}))
      ];
      const origin=(index) => modern?base+'/items/'+index :
        index<(d.cards?.length??0)?base+'/cards/'+index :
        base+'/charts/'+(index-(d.cards?.length??0));
      for (const [j,item] of items.entries()) {
        const ip=origin(j), slot='dashboard/'+d.id+'/item/'+j;
        for (const prop of ['title','description']) add(pin,ip+'/'+prop,
          slot+'/'+prop,item[prop],'dashboard',item.type+' tile',{view:d.id});
        for (const [k,series] of (item.series??[]).entries()) {
          add(pin,ip+'/series/'+k+'/label',slot+'/series/'+k+'/label',
            series.label,'dashboard-series','DashboardChart|RankingTile',{view:d.id});
        }
      }
    }
  }
  
  for (const p of pins) collectSchema(p);
  return occurrences;
}

