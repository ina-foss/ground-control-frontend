type TypeOption = { label: string; ext_id: string }

export function findOptionDataById (
    entries: { data: PluginAutocompleteValueDto[]; id: number }[],
    id: number
){
  return entries.find(entry => entry.id === id)?.data ?? []
}


export function findTypeOwnerOption (options: TypeOption[], type: TypeOption) {
    return options.find(
        option => option.label === type.label && option.ext_id === type.ext_id
    )
}

