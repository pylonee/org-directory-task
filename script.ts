interface Organization {
    id: number;
    name: string;
    director: string;
    phone: string;
    address: {
        city: string;
        street: string;
        house: string;
    };
}

class OrganizationsApp {
    private organizations: Organization[] = [];
    private currentPage: number = 1;
    private pageSize: number = 5;
    private sortField: keyof Organization | null = null;
    private sortDirection: 'asc' | 'desc' = 'asc';
    private searchTerm: string = '';
    private editingId: number | null = null;

    private elements = {
        tableBody: document.getElementById('tableBody') as HTMLTableSectionElement,
        searchInput: document.getElementById('searchInput') as HTMLInputElement,
        addButton: document.getElementById('addButton') as HTMLButtonElement,
        prevPage: document.getElementById('prevPage') as HTMLButtonElement,
        nextPage: document.getElementById('nextPage') as HTMLButtonElement,
        pageInfo: document.getElementById('pageInfo') as HTMLSpanElement,
        modal: document.getElementById('modal') as HTMLDivElement,
        modalTitle: document.getElementById('modalTitle') as HTMLHeadingElement,
        organizationForm: document.getElementById('organizationForm') as HTMLFormElement,
        submitButton: document.getElementById('submitButton') as HTMLButtonElement,
        cancelButton: document.getElementById('cancelButton') as HTMLButtonElement,
        closeButton: document.querySelector('.close') as HTMLSpanElement
    };

    private formFields = {
        name: document.getElementById('name') as HTMLInputElement,
        director: document.getElementById('director') as HTMLInputElement,
        phone: document.getElementById('phone') as HTMLInputElement,
        city: document.getElementById('city') as HTMLInputElement,
        street: document.getElementById('street') as HTMLInputElement,
        house: document.getElementById('house') as HTMLInputElement
    };

    constructor() {
        this.init();
        this.loadSampleData();
        this.render();
    }

    private init(): void {
        this.elements.searchInput.addEventListener('input', this.handleSearch.bind(this));
        this.elements.addButton.addEventListener('click', this.showAddModal.bind(this));
        this.elements.prevPage.addEventListener('click', this.prevPage.bind(this));
        this.elements.nextPage.addEventListener('click', this.nextPage.bind(this));
        this.elements.submitButton.addEventListener('click', this.handleSubmit.bind(this));
        this.elements.cancelButton.addEventListener('click', this.hideModal.bind(this));
        this.elements.closeButton.addEventListener('click', this.hideModal.bind(this));

        // Закрытие модального окна при клике вне его
        window.addEventListener('click', (e) => {
            if (e.target === this.elements.modal) {
                this.hideModal();
            }
        });

        // Валидация формы
        Object.values(this.formFields).forEach(field => {
            field.addEventListener('input', this.validateForm.bind(this));
        });

        // Сортировка по заголовкам таблицы
        document.querySelectorAll('th[data-sort]').forEach(th => {
            th.addEventListener('click', (e) => {
                const field = (e.currentTarget as HTMLElement).dataset.sort as keyof Organization;
                this.handleSort(field);
            });
        });
    }

    private loadSampleData(): void {
        this.organizations = [
            {
                id: 1,
                name: 'ООО "Вектор"',
                    director: 'Иванов И. И',
                    phone: '+7 000 123 4567',
                    address: { city: 'Москва', street: 'Ленина', house: '1' }
            },
                {
                    id: 2,
                    name: 'ИП Сидоров С. С.',
                    director: 'Сидоров С.С.',
                    phone: '+7 000 56 7899',
                    address: { city: 'Санкт-Петербург', street: 'Невский проспект', house: '2' }
                },
                {
                    id: 3,
                    name: 'ООО "Компания 3"',
                    director: 'Петров А. А.',
                    phone: '+7 111 222 33 44',
                    address: { city: 'Самара', street: 'Тульская', house: '3' }
                },
                {
                    id: 4,
                    name: 'ООО "Компания 4"',
                    director: 'Сидоров А. В.',
                    phone: '+7 000 111 11 11',
                    address: { city: 'Сочи', street: 'Морская', house: '4' }
                },
                {
                    id: 5,
                    name: 'ООО "Компания 5"',
                    director: 'Фамильев И. О.',
                    phone: '+7 000 111 22 33',
                    address: { city: 'Москва', street: 'Московская', house: '5' }
                },
                {
                    id: 6,
                    name: 'ИП "Компания 6"',
                    director: 'Геральт из Ривии',
                    phone: '+7 888 888 88 88',
                    address: { city: 'Каэрморхен', street: 'Первая', house: '1' }
                },
        ];
    }

    private handleSearch(e: Event): void {
        this.searchTerm = (e.target as HTMLInputElement).value.toLowerCase();
        this.currentPage = 1;
        this.render();
    }

    private handleSort(field: keyof Organization): void {
        if (this.sortField === field) {
            this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
        } else {
            this.sortField = field;
            this.sortDirection = 'asc';
        }
        this.render();
    }

    private getFilteredAndSortedOrganizations(): Organization[] {
        let filtered = this.organizations;

        // Фильтрация
        if (this.searchTerm) {
            filtered = filtered.filter(org => 
                org.director.toLowerCase().includes(this.searchTerm)
            );
        }

        // Сортировка
        if (this.sortField) {
            filtered = filtered.sort((a, b) => {
                const aVal = a[this.sortField!];
                const bVal = b[this.sortField!];
                
                if (typeof aVal === 'string' && typeof bVal === 'string') {
                    return this.sortDirection === 'asc' 
                        ? aVal.localeCompare(bVal)
                        : bVal.localeCompare(aVal);
                }
                return 0;
            });
        }

        return filtered;
    }

    private getPaginatedOrganizations(): Organization[] {
        const filtered = this.getFilteredAndSortedOrganizations();
        const startIndex = (this.currentPage - 1) * this.pageSize;
        return filtered.slice(startIndex, startIndex + this.pageSize);
    }

    private render(): void {
        this.renderTable();
        this.renderPagination();
        this.updateSortIndicators();
    }

    private renderTable(): void {
        const organizations = this.getPaginatedOrganizations();
        
        this.elements.tableBody.innerHTML = '';

        organizations.forEach(org => {
            const row = document.createElement('tr');
            row.addEventListener('click', (e) => {
                if (!(e.target as HTMLElement).closest('.delete-btn')) {
                    this.showEditModal(org);
                }
            });

            row.innerHTML = `
                <td>${this.escapeHtml(org.name)}</td>
                <td>${this.escapeHtml(org.director)}</td>
                <td>${this.escapeHtml(org.phone)}</td>
                <td>${this.getFullAddress(org.address)}</td>
                <td class="actions-column">
                    <button class="delete-btn" data-id="${org.id}">×</button>
                </td>
            `;

            this.elements.tableBody.appendChild(row);
        });

        this.elements.tableBody.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = parseInt((e.target as HTMLButtonElement).dataset.id!);
                this.deleteOrganization(id);
            });
        });
    }

    private renderPagination(): void {
        const filteredCount = this.getFilteredAndSortedOrganizations().length;
        const totalPages = Math.ceil(filteredCount / this.pageSize);

        this.elements.pageInfo.textContent = `Страница ${this.currentPage} из ${totalPages}`;
        this.elements.prevPage.disabled = this.currentPage === 1;
        this.elements.nextPage.disabled = this.currentPage === totalPages || totalPages === 0;
    }

    private updateSortIndicators(): void {
        document.querySelectorAll('th[data-sort]').forEach(th => {
            th.classList.remove('sorted-asc', 'sorted-desc');
        });

        if (this.sortField) {
            const activeTh = document.querySelector(`th[data-sort="${this.sortField}"]`);
            if (activeTh) {
                activeTh.classList.add(this.sortDirection === 'asc' ? 'sorted-asc' : 'sorted-desc');
            }
        }
    }

    private prevPage(): void {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.render();
        }
    }

    private nextPage(): void {
        const filteredCount = this.getFilteredAndSortedOrganizations().length;
        const totalPages = Math.ceil(filteredCount / this.pageSize);
        
        if (this.currentPage < totalPages) {
            this.currentPage++;
            this.render();
        }
    }

    private showAddModal(): void {
        this.editingId = null;
        this.elements.modalTitle.textContent = 'Добавить организацию';
        this.clearForm();
        this.showModal();
    }

    private showEditModal(organization: Organization): void {
        this.editingId = organization.id;
        this.elements.modalTitle.textContent = 'Редактировать организацию';
        
        this.formFields.name.value = organization.name;
        this.formFields.director.value = organization.director;
        this.formFields.phone.value = organization.phone;
        this.formFields.city.value = organization.address.city;
        this.formFields.street.value = organization.address.street;
        this.formFields.house.value = organization.address.house;

        this.validateForm();
        this.showModal();
    }

    private showModal(): void {
        this.elements.modal.style.display = 'block';
    }

    private hideModal(): void {
        this.elements.modal.style.display = 'none';
        this.clearForm();
    }

    private clearForm(): void {
        this.organizationForm.reset();
        this.validateForm();
    }

    private validateForm(): void {
        const isFormValid = Object.values(this.formFields).every(field => field.value.trim() !== '');
        this.elements.submitButton.disabled = !isFormValid;
    }

    private handleSubmit(): void {
        if (this.elements.submitButton.disabled) return;

        const organizationData: Omit<Organization, 'id'> = {
            name: this.formFields.name.value.trim(),
            director: this.formFields.director.value.trim(),
            phone: this.formFields.phone.value.trim(),
            address: {
                city: this.formFields.city.value.trim(),
                street: this.formFields.street.value.trim(),
                house: this.formFields.house.value.trim()
            }
        };

        if (this.editingId) {
            this.updateOrganization(this.editingId, organizationData);
        } else {
            this.addOrganization(organizationData);
        }

        this.hideModal();
    }

    private addOrganization(orgData: Omit<Organization, 'id'>): void {
        const newId = Math.max(...this.organizations.map(o => o.id)) + 1;
        const newOrganization: Organization = { ...orgData, id: newId };
        
        this.organizations.push(newOrganization);
        this.render();
    }

    private updateOrganization(id: number, orgData: Omit<Organization, 'id'>): void {
        const index = this.organizations.findIndex(org => org.id === id);
        if (index !== -1) {
            this.organizations[index] = { ...orgData, id };
            this.render();
        }
    }

    private deleteOrganization(id: number): void {
        if (confirm('Вы уверены, что хотите удалить эту организацию?')) {
            this.organizations = this.organizations.filter(org => org.id !== id);
            this.render();
        }
    }

    private getFullAddress(address: Organization['address']): string {
        return `${address.city}, ${address.street}, ${address.house}`;
    }

    private escapeHtml(unsafe: string): string {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    get organizationForm(): HTMLFormElement {
        return this.elements.organizationForm;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new OrganizationsApp();
});