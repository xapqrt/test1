const drop_zone_thing = document.getElementById('drop_zone_thing');
const the_file_tree = document.getElementById('the_file_tree');
const code_preview_block = document.getElementById('code_preview_block');
const raw_tokens_val = document.getElementById('raw_tokens_val');
const squeezed_tokens_val = document.getElementById('squeezed_tokens_val');
const tokens_saved_val = document.getElementById('tokens_saved_val');
const copy_prompt_btn = document.getElementById('copy_prompt_btn');
const reset_app_btn = document.getElementById('reset_app_btn');
const opt_strip_multi = document.getElementById('opt_strip_multi');
const opt_strip_single = document.getElementById('opt_strip_single');
const opt_strip_logs = document.getElementById('opt_strip_logs');
const opt_strip_empty = document.getElementById('opt_strip_empty');

const files_state = {
    tree: {},
    flat_files: {},
    active_file_path: null
};










['dragenter', 'dragover', 'dragleave', 'drop'].forEach(evt_name => {
    window.addEventListener(evt_name, e => e.preventDefault());
    drop_zone_thing.addEventListener(evt_name, e => e.preventDefault());
});

['dragenter', 'dragover'].forEach(evt_name => {
    drop_zone_thing.addEventListener(evt_name, () => {
        drop_zone_thing.classList.add('dragover_active');
    });
});

['dragleave', 'drop'].forEach(evt_name => {
    drop_zone_thing.addEventListener(evt_name, () => {
        drop_zone_thing.classList.remove('dragover_active');
    });
});










drop_zone_thing.addEventListener('drop', e => {
    const dropped_items_list = e.dataTransfer.items;
    if (dropped_items_list) {
        for (let i = 0; i < dropped_items_list.length; i++) {
            const current_entry = dropped_items_list[i].webkitGetAsEntry();
            if (current_entry) {
                traverse_dropped_entry(current_entry);
            }
        }
    }
});










function traverse_dropped_entry(entry_node, target_path_string = '') {
    const skip_names_list = ['node_modules', '.git', '.venv', 'dist', 'build', '.DS_Store'];
    if (skip_names_list.includes(entry_node.name) || entry_node.name.startsWith('.')) {
        return;
    }
    const full_node_path = target_path_string ? `${target_path_string}/${entry_node.name}` : entry_node.name;
    if (entry_node.isFile) {
        entry_node.file(loaded_file => {
            process_single_file(loaded_file, full_node_path);
        });
    } else if (entry_node.isDirectory) {
        const dir_reader_object = entry_node.createReader();
        const parse_directory_entries = () => {
            dir_reader_object.readEntries(list_of_sub_entries => {
                if (list_of_sub_entries.length > 0) {
                    list_of_sub_entries.forEach(sub_entry => {
                        traverse_dropped_entry(sub_entry, full_node_path);
                    });
                    parse_directory_entries();
                }
            });
        };
        parse_directory_entries();
    }
}










function process_single_file(file_ref, file_path_string) {
    const file_reader_inst = new FileReader();
    file_reader_inst.onload = () => {
        const text_content = file_reader_inst.result;
        store_file_in_state(file_path_string, text_content);
    };
    file_reader_inst.readAsText(file_ref);
}










function store_file_in_state(file_path_string, text_content) {
    files_state.flat_files[file_path_string] = {
        checked: true,
        raw: text_content,
        squeezed: ''
    };
    const path_parts_array = file_path_string.split('/');
    let current_node_level = files_state.tree;
    path_parts_array.forEach((part_name, idx_num) => {
        const is_file_node = idx_num === path_parts_array.length - 1;
        if (!current_node_level[part_name]) {
            current_node_level[part_name] = {
                name: part_name,
                path: path_parts_array.slice(0, idx_num + 1).join('/'),
                isFile: is_file_node,
                children: is_file_node ? null : {}
            };
        }
        if (!is_file_node) {
            current_node_level = current_node_level[part_name].children;
        }
    });
    run_squeezer_and_stats();
    rebuild_visual_tree_ui();
}










function toggle_file_checkbox(file_path_string, checked_bool) {
    if (files_state.flat_files[file_path_string]) {
        files_state.flat_files[file_path_string].checked = checked_bool;
    }
    run_squeezer_and_stats();
}










function toggle_folder_checkboxes(node_tree_branch, checked_bool) {
    Object.keys(node_tree_branch).forEach(node_key => {
        const item_node = node_tree_branch[node_key];
        if (item_node.isFile) {
            if (files_state.flat_files[item_node.path]) {
                files_state.flat_files[item_node.path].checked = checked_bool;
            }
        } else if (item_node.children) {
            toggle_folder_checkboxes(item_node.children, checked_bool);
        }
    });
    run_squeezer_and_stats();
    rebuild_visual_tree_ui();
}
