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










function rebuild_visual_tree_ui() {
    the_file_tree.innerHTML = '';
    const root_element_wrapper = generate_tree_element(files_state.tree);
    the_file_tree.appendChild(root_element_wrapper);
}










function generate_tree_element(node_branch_obj) {
    const parent_node_wrapper = document.createElement('div');
    parent_node_wrapper.className = 'tree_node';
    
    Object.keys(node_branch_obj).forEach(node_key => {
        const item_node = node_branch_obj[node_key];
        const node_element_row = document.createElement('div');
        node_element_row.className = 'tree_node_row';
        
        const checkbox_input_el = document.createElement('input');
        checkbox_input_el.type = 'checkbox';
        if (item_node.isFile) {
            checkbox_input_el.checked = files_state.flat_files[item_node.path]?.checked ?? true;
            checkbox_input_el.addEventListener('change', () => {
                toggle_file_checkbox(item_node.path, checkbox_input_el.checked);
            });
        } else {
            checkbox_input_el.checked = check_if_folder_checked(item_node.children);
            checkbox_input_el.addEventListener('change', () => {
                toggle_folder_checkboxes(item_node.children, checkbox_input_el.checked);
            });
        }
        
        const node_icon_span = document.createElement('span');
        node_icon_span.className = 'node_icon';
        node_icon_span.textContent = item_node.isFile ? '📄' : '📁';
        
        const node_name_span = document.createElement('span');
        node_name_span.className = 'node_name';
        node_name_span.textContent = item_node.name;
        
        node_element_row.appendChild(checkbox_input_el);
        node_element_row.appendChild(node_icon_span);
        node_element_row.appendChild(node_name_span);
        
        const node_container = document.createElement('div');
        node_container.className = item_node.isFile ? 'file_node' : 'folder_node';
        node_container.appendChild(node_element_row);
        
        if (item_node.isFile) {
            if (files_state.active_file_path === item_node.path) {
                node_element_row.classList.add('active_file_row');
            }
            node_element_row.addEventListener('click', (e) => {
                if (e.target.tagName !== 'INPUT') {
                    document.querySelectorAll('.tree_node_row').forEach(row => {
                        row.classList.remove('active_file_row');
                    });
                    node_element_row.classList.add('active_file_row');
                    files_state.active_file_path = item_node.path;
                    update_code_preview_panel();
                }
            });
        }
        
        if (!item_node.isFile && item_node.children) {
            const child_container_div = document.createElement('div');
            child_container_div.className = 'tree_node_children';
            
            const rendered_children = generate_tree_element(item_node.children);
            child_container_div.appendChild(rendered_children);
            node_container.appendChild(child_container_div);
            
            node_element_row.addEventListener('click', (e) => {
                if (e.target.tagName !== 'INPUT') {
                    node_container.classList.toggle('collapsed_folder');
                }
            });
        }
        
        parent_node_wrapper.appendChild(node_container);
    });
    
    return parent_node_wrapper;
}










function check_if_folder_checked(node_tree_branch) {
    let all_checked_state = true;
    Object.keys(node_tree_branch).forEach(node_key => {
        const item_node = node_tree_branch[node_key];
        if (item_node.isFile) {
            if (files_state.flat_files[item_node.path] && !files_state.flat_files[item_node.path].checked) {
                all_checked_state = false;
            }
        } else if (item_node.children) {
            if (!check_if_folder_checked(item_node.children)) {
                all_checked_state = false;
            }
        }
    });
    return all_checked_state;
}










function mass_toggle_files(checked_bool) {
    Object.keys(files_state.flat_files).forEach(file_path => {
        files_state.flat_files[file_path].checked = checked_bool;
    });
    run_squeezer_and_stats();
    rebuild_visual_tree_ui();
}










document.getElementById('select_all_btn').addEventListener('click', () => mass_toggle_files(true));
document.getElementById('deselect_all_btn').addEventListener('click', () => mass_toggle_files(false));










function strip_single_line_comments(code_str) {
    return code_str.replace(/([^:\\]|^)\/\/.*$/gm, '$1');
}










function strip_multiline_comments(code_str) {
    return code_str.replace(/\/\*[\s\S]*?\*\//g, '');
}










function strip_console_logs(code_str) {
    return code_str.replace(/\bconsole\.log\s*\([\s\S]*?\);?/g, '');
}










function strip_excess_empty_lines(code_str) {
    return code_str.replace(/(\r?\n){3,}/g, '\n\n').trim();
}










function run_squeezer_and_stats() {
    Object.keys(files_state.flat_files).forEach(file_path => {
        const file_entry = files_state.flat_files[file_path];
        let squeezed_code_junk = file_entry.raw;
        
        if (opt_strip_multi.checked) {
            squeezed_code_junk = strip_multiline_comments(squeezed_code_junk);
        }
        if (opt_strip_single.checked) {
            squeezed_code_junk = strip_single_line_comments(squeezed_code_junk);
        }
        if (opt_strip_logs.checked) {
            squeezed_code_junk = strip_console_logs(squeezed_code_junk);
        }
        if (opt_strip_empty.checked) {
            squeezed_code_junk = strip_excess_empty_lines(squeezed_code_junk);
        }
        
        file_entry.squeezed = squeezed_code_junk;
    });
    
    update_stats_dashboard();
    update_code_preview_panel();
}










function estimate_token_count(text_str) {
    if (!text_str) {
        return 0;
    }
    const token_guess = Math.ceil(text_str.length / 4);
    return token_guess;
}










function update_stats_dashboard() {
    let aggregate_raw_count = 0;
    let aggregate_squeezed_count = 0;
    
    Object.keys(files_state.flat_files).forEach(file_path => {
        const file_entry = files_state.flat_files[file_path];
        if (file_entry.checked) {
            aggregate_raw_count += estimate_token_count(file_entry.raw);
            aggregate_squeezed_count += estimate_token_count(file_entry.squeezed);
        }
    });
    
    let savings_percent = 0;
    if (aggregate_raw_count > 0) {
        savings_percent = Math.round(((aggregate_raw_count - aggregate_squeezed_count) / aggregate_raw_count) * 100);
    }
    
    raw_tokens_val.textContent = aggregate_raw_count.toLocaleString();
    squeezed_tokens_val.textContent = aggregate_squeezed_count.toLocaleString();
    tokens_saved_val.textContent = `${savings_percent}%`;
}










function update_code_preview_panel() {
    const active_file_path = files_state.active_file_path;
    if (active_file_path && files_state.flat_files[active_file_path]) {
        code_preview_block.textContent = files_state.flat_files[active_file_path].squeezed;
    } else {
        code_preview_block.textContent = 'Select a file to preview...';
    }
}










function generate_squeezed_prompt() {
    let result_prompt_str = '';
    Object.keys(files_state.flat_files).forEach(file_path => {
        const file_entry = files_state.flat_files[file_path];
        if (file_entry.checked) {
            const extension_part = file_path.split('.').pop() || 'js';
            result_prompt_str += `File: /${file_path}\n\n\`\`\`${extension_part}\n${file_entry.squeezed}\n\`\`\`\n\n`;
        }
    });
    return result_prompt_str;
}










function copy_prompt_to_clipboard() {
    const prompt_text = generate_squeezed_prompt();
    navigator.clipboard.writeText(prompt_text).then(() => {
        const original_btn_label = copy_prompt_btn.textContent;
        copy_prompt_btn.textContent = 'Copied!';
        copy_prompt_btn.style.backgroundColor = 'hsl(120, 70%, 40%)';
        setTimeout(() => {
            copy_prompt_btn.textContent = original_btn_label;
            copy_prompt_btn.style.backgroundColor = '';
        }, 1500);
    });
}










copy_prompt_btn.addEventListener('click', copy_prompt_to_clipboard);










function reset_application_state() {
    files_state.tree = {};
    files_state.flat_files = {};
    files_state.active_file_path = null;
    the_file_tree.innerHTML = '';
    code_preview_block.textContent = 'Drop files to see preview...';
    raw_tokens_val.textContent = '0';
    squeezed_tokens_val.textContent = '0';
    tokens_saved_val.textContent = '0%';
}










reset_app_btn.addEventListener('click', reset_application_state);

[opt_strip_multi, opt_strip_single, opt_strip_logs, opt_strip_empty].forEach(opt_el => {
    opt_el.addEventListener('change', run_squeezer_and_stats);
});
